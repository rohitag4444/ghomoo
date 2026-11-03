

import mongoose, { Types } from "mongoose";
import { Router } from "express";
import requireAuth, {
  type AuthenticatedRequest,
} from "../middleware/auth";
import requireAdmin from "../middleware/requireAdmin";
import User from "../models/User";
import GuideProfile from "../models/GuideProfile";
import AuditLog from "../models/AuditLog";

const router = Router();

// Apply to become a guide
router.post("/apply", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await User.findOne({
      firebaseUid: req.uid,
      accountStatus: "active",
      isActive: true,
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: "Active user profile not found",
      });
      return;
    }

    const existingApplication = await GuideProfile.findOne({
      userId: user._id,
    });

    if (existingApplication) {
      res.status(409).json({
        success: false,
        message: "Guide application already exists",
        verificationStatus: existingApplication.verificationStatus,
      });
      return;
    }

    const bio =
      typeof req.body.bio === "string" ? req.body.bio.trim() : "";

    const languages: unknown[] = Array.isArray(req.body.languages)
      ? req.body.languages
      : [];

    if (bio.length > 1000) {
      res.status(400).json({
        success: false,
        message: "Bio must be at most 1000 characters",
      });
      return;
    }

    if (
      languages.length > 20 ||
      !languages.every(
        (language: unknown) =>
          typeof language === "string" &&
          language.trim().length > 0 &&
          language.trim().length <= 50,
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Languages must be an array of up to 20 valid strings",
      });
      return;
    }

    const application = await GuideProfile.create({
      userId: user._id,
      bio,
      languages: languages.map((language) =>
        (language as string).trim(),
      ),
      verificationStatus: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Guide application submitted successfully",
      application,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "Guide application already exists",
      });
      return;
    }

    console.error("Guide application error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to submit guide application",
    });
  }
});

// Get the logged-in user's guide application
router.get("/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await User.findOne({
      firebaseUid: req.uid,
      accountStatus: "active",
      isActive: true,
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: "Active user profile not found",
      });
      return;
    }

    const application = await GuideProfile.findOne({
      userId: user._id,
    });

    if (!application) {
      res.status(404).json({
        success: false,
        message: "Guide application not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    console.error("Fetch guide application error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch guide application",
    });
  }
});

// Get pending applications (admin only)
router.get(
  "/applications/pending",
  requireAuth,
  requireAdmin,
  async (_req, res) => {
    try {
      const applications = await GuideProfile.find({
        verificationStatus: "pending",
      })
        .sort({ createdAt: 1 })
        .populate("userId", "name email");

      res.status(200).json({
        success: true,
        count: applications.length,
        applications,
      });
    } catch (error) {
      console.error("Fetch pending guide applications error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch pending guide applications",
      });
    }
  },
);

// Approve or reject a guide application (admin only)
router.patch(
  "/applications/:id/review",
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res) => {
    const applicationId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!applicationId || !Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({
        success: false,
        message: "Invalid application ID",
      });
      return;
    }

    const { decision } = req.body;

    if (decision !== "approved" && decision !== "rejected") {
      res.status(400).json({
        success: false,
        message: 'Decision must be either "approved" or "rejected"',
      });
      return;
    }

    const note =
      req.body.note === undefined
        ? ""
        : typeof req.body.note === "string"
          ? req.body.note.trim()
          : null;

    if (
      note === null ||
      note.length > 500 ||
      (decision === "rejected" && note.length === 0)
    ) {
      res.status(400).json({
        success: false,
        message:
          decision === "rejected"
            ? "A rejection reason is required and must be at most 500 characters"
            : "Review note must be a string of at most 500 characters",
      });
      return;
    }

    const session = await mongoose.startSession();

    let failureStatus = 500;
    let failureMessage = "Unable to review guide application";

    try {
      await session.withTransaction(async () => {
        // Verify the acting admin inside the transaction.
        const adminUser = await User.findOne({
          firebaseUid: req.uid,
          role: "admin",
          accountStatus: "active",
          isActive: true,
        })
          .select("_id")
          .session(session);

        if (!adminUser) {
          failureStatus = 403;
          failureMessage = "Active admin profile not found";
          throw new Error("REVIEW_FAILED");
        }

        const existingApplication = await GuideProfile.findById(
          applicationId,
        ).session(session);

        if (!existingApplication) {
          failureStatus = 404;
          failureMessage = "Guide application not found";
          throw new Error("REVIEW_FAILED");
        }

        if (existingApplication.verificationStatus !== "pending") {
          failureStatus = 409;
          failureMessage = "Guide application has already been reviewed";
          throw new Error("REVIEW_FAILED");
        }

        const application = await GuideProfile.findOneAndUpdate(
          {
            _id: applicationId,
            verificationStatus: "pending",
          },
          {
            $set: {
              verificationStatus: decision,
              verificationNote: note,
            },
          },
          {
            session,
            returnDocument: "after",
            runValidators: true,
          },
        );

        if (!application) {
          failureStatus = 409;
          failureMessage = "Guide application has already been reviewed";
          throw new Error("REVIEW_FAILED");
        }

        if (decision === "approved") {
          const updatedUser = await User.updateOne(
            {
              _id: application.userId,
              accountStatus: "active",
              isActive: true,
            },
            {
              $set: { role: "guide" },
            },
            { session },
          );

          if (updatedUser.matchedCount === 0) {
            failureStatus = 409;
            failureMessage =
              "The applicant's active user profile was not found";
            throw new Error("REVIEW_FAILED");
          }
        }

        // Store the audit event in the same transaction.
        await AuditLog.create(
          [
            {
              actorId: adminUser._id,
              action:
                decision === "approved"
                  ? "guide_application.approved"
                  : "guide_application.rejected",
              targetType: "GuideProfile",
              targetId: existingApplication._id,
              metadata: {
                decision,
                reviewNote: note,
              },
            },
          ],
          { session },
        );
      });

      const reviewedApplication = await GuideProfile.findById(
        applicationId,
      ).populate("userId", "name email");

      if (!reviewedApplication) {
        res.status(404).json({
          success: false,
          message: "Reviewed application could not be retrieved",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message:
          decision === "approved"
            ? "Guide application approved successfully"
            : "Guide application rejected successfully",
        application: reviewedApplication,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "REVIEW_FAILED") {
        res.status(failureStatus).json({
          success: false,
          message: failureMessage,
        });
        return;
      }

      console.error("Review guide application error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to review guide application",
      });
    } finally {
      await session.endSession();
    }
  },
);

export default router;

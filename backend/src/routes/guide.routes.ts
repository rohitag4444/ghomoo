import mongoose, { Types } from "mongoose";
import { Router } from "express";
import requireAuth, {
  type AuthenticatedRequest,
} from "../middleware/auth";
import requireAdmin from "../middleware/requireAdmin";
import requireApprovedGuide, {
  type GuideRequest,
} from "../middleware/requireApprovedGuide";
import User from "../models/User";
import GuideProfile from "../models/GuideProfile";
import AuditLog from "../models/AuditLog";
import Experience from "../models/Experience";
import Booking from "../models/Booking";
import Review from "../models/Review";

const router = Router();

// Apply to become a guide
router.post("/apply", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.uid) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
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
        application: existingApplication,
      });
      return;
    }

    const body: Record<string, unknown> =
      typeof req.body === "object" && req.body !== null ? req.body : {};

    const bio = typeof body.bio === "string" ? body.bio.trim() : "";

    if (bio.length < 40 || bio.length > 1000) {
      res.status(400).json({
        success: false,
        message: "Bio must be between 40 and 1000 characters",
      });
      return;
    }

    const languagesRaw = Array.isArray(body.languages) ? body.languages : [];
    if (
      languagesRaw.length === 0 ||
      languagesRaw.length > 20 ||
      !languagesRaw.every(
        (language: unknown) =>
          typeof language === "string" &&
          language.trim().length > 0 &&
          language.trim().length <= 50
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Languages must be an array of 1 to 20 valid strings",
      });
      return;
    }

    const specializationsRaw = Array.isArray(body.specializations)
      ? body.specializations
      : Array.isArray(body.expertise)
        ? body.expertise
        : [];

    if (
      specializationsRaw.length > 20 ||
      !specializationsRaw.every(
        (item: unknown) =>
          typeof item === "string" &&
          item.trim().length > 0 &&
          item.trim().length <= 100
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Specializations must be an array of up to 20 valid strings",
      });
      return;
    }

    let experienceYears = 0;
    if (
      body.experienceYears !== undefined &&
      body.experienceYears !== null &&
      body.experienceYears !== ""
    ) {
      const parsedExp = Number(body.experienceYears);
      if (Number.isNaN(parsedExp) || parsedExp < 0 || parsedExp > 80) {
        res.status(400).json({
          success: false,
          message: "Experience years must be a number between 0 and 80",
        });
        return;
      }
      experienceYears = Math.round(parsedExp);
    }

    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";
    if (phone.length > 30) {
      res.status(400).json({
        success: false,
        message: "Phone number cannot exceed 30 characters",
      });
      return;
    }

    const location =
      typeof body.location === "string" ? body.location.trim() : "";
    let city = typeof body.city === "string" ? body.city.trim() : "";
    let state = typeof body.state === "string" ? body.state.trim() : "";

    if (location && (!city || !state)) {
      if (location.includes(",")) {
        const parts = location.split(",").map((p) => p.trim());
        if (!city && parts[0]) city = parts[0];
        if (!state && parts[1]) state = parts[1];
      } else if (!city) {
        city = location;
      }
    }

    if (city.length > 100 || state.length > 100 || location.length > 200) {
      res.status(400).json({
        success: false,
        message: "Location fields must be under allowed length limits",
      });
      return;
    }

    const supportingInformation =
      typeof body.supportingInformation === "string"
        ? body.supportingInformation.trim()
        : "";

    if (supportingInformation.length > 2000) {
      res.status(400).json({
        success: false,
        message: "Supporting information must not exceed 2000 characters",
      });
      return;
    }

    // If applicant provided a full name, validate and keep user name updated
    if (body.fullName !== undefined && body.fullName !== null) {
      if (
        typeof body.fullName !== "string" ||
        body.fullName.trim().length < 2 ||
        body.fullName.trim().length > 100
      ) {
        res.status(400).json({
          success: false,
          message: "Full name must be between 2 and 100 characters",
        });
        return;
      }

      const trimmedName = body.fullName.trim();
      const roleNames = ["traveller", "traveler", "guide", "admin", "owner"];
      if (roleNames.includes(trimmedName.toLowerCase())) {
        res.status(400).json({
          success: false,
          message: "Full name cannot be an account role",
        });
        return;
      }

      if (user.name !== trimmedName) {
        user.name = trimmedName;
        await user.save();
      }
    }

    const application = await GuideProfile.create({
      userId: user._id,
      bio,
      phone,
      location,
      city,
      state,
      languages: languagesRaw.map((l) => (l as string).trim()),
      specializations: specializationsRaw.map((s) => (s as string).trim()),
      experienceYears,
      supportingInformation,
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
    if (!req.uid) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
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
        message: "Active user profile not found",
      });
      return;
    }

    const appQuery = GuideProfile.findOne({
      userId: user._id,
    });
    const application =
      typeof (appQuery as unknown as { populate?: unknown }).populate === "function"
        ? await (appQuery as any).populate("userId", "name email profilePhotoUrl")
        : await appQuery;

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
      profile: application,
      guide: user,
    });
  } catch (error) {
    console.error("Fetch guide application error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch guide application",
    });
  }
});

// Update the logged-in approved guide's own profile
router.patch(
  "/me",
  requireAuth,
  requireApprovedGuide,
  async (req: GuideRequest, res) => {
    try {
      const guideProfile = req.guideProfile;
      const guideUser = req.guideUser;

      if (!guideProfile || !guideUser) {
        res.status(403).json({
          success: false,
          message: "Approved guide profile is required",
        });
        return;
      }

      const body = req.body;
      if (typeof body !== "object" || body === null || Array.isArray(body)) {
        res.status(400).json({
          success: false,
          message: "Request body must be a JSON object",
        });
        return;
      }

      // Check for forbidden fields that a guide must never alter
      const forbiddenFields = [
        "verificationStatus",
        "verificationNote",
        "userId",
        "_id",
        "role",
        "createdAt",
        "updatedAt",
      ];
      for (const field of forbiddenFields) {
        if (field in body) {
          res.status(400).json({
            success: false,
            message: `Field "${field}" cannot be modified by guide.`,
          });
          return;
        }
      }

      const updates: Record<string, unknown> = {};

      if (body.bio !== undefined) {
        if (typeof body.bio !== "string" || body.bio.trim().length > 1000) {
          res.status(400).json({
            success: false,
            message: "Bio must be a string of at most 1000 characters.",
          });
          return;
        }
        updates.bio = body.bio.trim();
      }

      if (body.phone !== undefined) {
        if (typeof body.phone !== "string" || body.phone.trim().length > 30) {
          res.status(400).json({
            success: false,
            message: "Phone must be a string of at most 30 characters.",
          });
          return;
        }
        updates.phone = body.phone.trim();
      }

      if (body.location !== undefined) {
        if (typeof body.location !== "string" || body.location.trim().length > 200) {
          res.status(400).json({
            success: false,
            message: "Location must be a string of at most 200 characters.",
          });
          return;
        }
        updates.location = body.location.trim();
      }

      if (body.city !== undefined) {
        if (typeof body.city !== "string" || body.city.trim().length > 100) {
          res.status(400).json({
            success: false,
            message: "City must be a string of at most 100 characters.",
          });
          return;
        }
        updates.city = body.city.trim();
      }

      if (body.state !== undefined) {
        if (typeof body.state !== "string" || body.state.trim().length > 100) {
          res.status(400).json({
            success: false,
            message: "State must be a string of at most 100 characters.",
          });
          return;
        }
        updates.state = body.state.trim();
      }

      if (body.languages !== undefined) {
        if (
          !Array.isArray(body.languages) ||
          body.languages.length === 0 ||
          body.languages.length > 20 ||
          !body.languages.every(
            (lang: unknown) =>
              typeof lang === "string" &&
              lang.trim().length > 0 &&
              lang.trim().length <= 50,
          )
        ) {
          res.status(400).json({
            success: false,
            message: "Languages must be an array of 1 to 20 non-empty strings (max 50 chars each).",
          });
          return;
        }
        updates.languages = body.languages.map((l: string) => l.trim());
      }

      const specs = body.specializations ?? body.expertise;
      if (specs !== undefined) {
        if (
          !Array.isArray(specs) ||
          specs.length > 20 ||
          !specs.every(
            (item: unknown) =>
              typeof item === "string" &&
              item.trim().length > 0 &&
              item.trim().length <= 100,
          )
        ) {
          res.status(400).json({
            success: false,
            message: "Specializations must be an array of up to 20 strings (max 100 chars each).",
          });
          return;
        }
        updates.specializations = specs.map((s: string) => s.trim());
      }

      if (body.experienceYears !== undefined) {
        const years = Number(body.experienceYears);
        if (!Number.isInteger(years) || years < 0 || years > 80) {
          res.status(400).json({
            success: false,
            message: "experienceYears must be an integer between 0 and 80.",
          });
          return;
        }
        updates.experienceYears = years;
      }

      if (body.hourlyRate !== undefined) {
        const rate = Number(body.hourlyRate);
        if (Number.isNaN(rate) || rate < 0 || rate > 1000000) {
          res.status(400).json({
            success: false,
            message: "hourlyRate must be a number between 0 and 1,000,000.",
          });
          return;
        }
        updates.hourlyRate = rate;
      }

      if (body.dailyRate !== undefined) {
        const rate = Number(body.dailyRate);
        if (Number.isNaN(rate) || rate < 0 || rate > 1000000) {
          res.status(400).json({
            success: false,
            message: "dailyRate must be a number between 0 and 1,000,000.",
          });
          return;
        }
        updates.dailyRate = rate;
      }

      if (body.isAvailable !== undefined) {
        if (typeof body.isAvailable !== "boolean") {
          res.status(400).json({
            success: false,
            message: "isAvailable must be a boolean.",
          });
          return;
        }
        updates.isAvailable = body.isAvailable;
      }

      const updatedProfile = await GuideProfile.findByIdAndUpdate(
        guideProfile._id,
        { $set: updates },
        { returnDocument: "after", runValidators: true },
      ).populate("userId", "name email profilePhotoUrl");

      res.status(200).json({
        success: true,
        message: "Guide profile updated successfully.",
        profile: updatedProfile,
        application: updatedProfile,
      });
    } catch (error) {
      console.error("Update guide profile error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to update guide profile.",
      });
    }
  },
);

// Update availability status for the logged-in approved guide
router.patch(
  "/me/availability",
  requireAuth,
  requireApprovedGuide,
  async (req: GuideRequest, res) => {
    try {
      const guideProfile = req.guideProfile;
      if (!guideProfile) {
        res.status(403).json({
          success: false,
          message: "Approved guide profile is required",
        });
        return;
      }

      const { isAvailable } = req.body;
      if (typeof isAvailable !== "boolean") {
        res.status(400).json({
          success: false,
          message: "isAvailable must be a boolean.",
        });
        return;
      }

      guideProfile.isAvailable = isAvailable;
      await guideProfile.save();

      res.status(200).json({
        success: true,
        message: `Availability updated to ${isAvailable ? "available" : "unavailable"}.`,
        isAvailable: guideProfile.isAvailable,
      });
    } catch (error) {
      console.error("Update guide availability error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to update guide availability.",
      });
    }
  },
);

// Get real dashboard statistics for the logged-in approved guide
router.get(
  "/me/stats",
  requireAuth,
  requireApprovedGuide,
  async (req: GuideRequest, res) => {
    try {
      const guideUser = req.guideUser;
      const guideProfile = req.guideProfile;

      if (!guideUser || !guideProfile) {
        res.status(403).json({
          success: false,
          message: "Approved guide profile is required",
        });
        return;
      }

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const [
        experienceCount,
        pendingBookingsCount,
        confirmedBookingsCount,
        completedBookingsCount,
        monthlyBookings,
        reviewStats,
      ] = await Promise.all([
        Experience.countDocuments({ createdBy: guideUser._id, isActive: true }),
        Booking.countDocuments({ guideId: guideUser._id, status: "pending" }),
        Booking.countDocuments({ guideId: guideUser._id, status: "confirmed" }),
        Booking.countDocuments({ guideId: guideUser._id, status: "completed" }),
        Booking.find({
          guideId: guideUser._id,
          status: { $in: ["confirmed", "completed"] },
          createdAt: { $gte: startOfMonth },
        }).select("totalPrice"),
        Review.aggregate([
          { $match: { guideId: guideUser._id, isVisible: true } },
          {
            $group: {
              _id: null,
              avgRating: { $avg: "$rating" },
              count: { $sum: 1 },
            },
          },
        ]),
      ]);

      const monthlyEarnings = monthlyBookings.reduce(
        (sum, b) => sum + (b.totalPrice || 0),
        0,
      );
      const avgRating = reviewStats[0]?.avgRating
        ? Number(reviewStats[0].avgRating.toFixed(1))
        : 0;
      const reviewCount = reviewStats[0]?.count ?? 0;

      res.status(200).json({
        success: true,
        stats: {
          experienceCount,
          pendingBookingsCount,
          confirmedBookingsCount,
          completedBookingsCount,
          monthlyEarnings,
          rating: avgRating,
          reviewCount,
          isAvailable: guideProfile.isAvailable,
          verificationStatus: guideProfile.verificationStatus,
        },
      });
    } catch (error) {
      console.error("Get guide stats error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to calculate guide dashboard statistics.",
      });
    }
  },
);

// Get all guide applications with optional status filter (admin only)
router.get(
  "/applications",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const { status } = req.query;
      const query: Record<string, any> = {};
      if (status && status !== "all" && ["pending", "approved", "rejected"].includes(status as string)) {
        query.verificationStatus = status;
      }
      const applications = await GuideProfile.find(query)
        .sort({ createdAt: -1 })
        .populate("userId", "name email");

      res.status(200).json({
        success: true,
        count: applications.length,
        applications,
      });
    } catch (error) {
      console.error("Fetch guide applications error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch guide applications",
      });
    }
  },
);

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
          isActive: true,
          $or: [
            { accountStatus: "active" },
            { accountStatus: { $exists: false } },
          ],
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
              isActive: true,
              $or: [
                { accountStatus: "active" },
                { accountStatus: { $exists: false } },
              ],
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

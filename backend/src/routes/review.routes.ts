import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";

import requireAuth, {
  type AuthenticatedRequest,
} from "../middleware/auth";
import requireAdmin from "../middleware/requireAdmin";

import Review from "../models/Review";
import Booking from "../models/Booking";
import User from "../models/User";

const router = Router();

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isValidId = (value: unknown): value is string =>
  typeof value === "string" && mongoose.Types.ObjectId.isValid(value);

const getParam = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

const getActiveUser = async (uid: string) =>
  User.findOne({
    firebaseUid: uid,
    isActive: true,
    accountStatus: "active",
  });

const isDuplicateKeyError = (error: unknown): boolean =>
  isObject(error) && error.code === 11000;

const validRating = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= 5;

const validImages = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length <= 5 &&
  value.every(
    (item) =>
      typeof item === "string" &&
      item.trim().length > 0 &&
      item.trim().length <= 2048
  );

const validPagination = (
  pageValue: unknown,
  limitValue: unknown
): { page: number; limit: number } | null => {
  const page = Number(pageValue ?? 1);
  const limit = Number(limitValue ?? 20);

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    return null;
  }

  return { page, limit };
};

// POST /api/reviews
// A traveller can review a guide after a completed booking.
router.post(
  "/",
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

      const user = await getActiveUser(req.uid);

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required.",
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

      const allowedFields = [
        "bookingId",
        "rating",
        "title",
        "comment",
        "images",
      ];

      if (
        Object.keys(body).some((key) => !allowedFields.includes(key)) ||
        !isValidId(body.bookingId) ||
        !validRating(body.rating) ||
        typeof body.comment !== "string" ||
        body.comment.trim().length < 10 ||
        body.comment.trim().length > 2000 ||
        (body.title !== undefined &&
          (typeof body.title !== "string" || body.title.length > 120)) ||
        (body.images !== undefined && !validImages(body.images))
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid review data.",
        });
        return;
      }

      const booking = await Booking.findOne({
        _id: body.bookingId,
        travellerId: user._id,
        status: "completed",
      });

      if (!booking) {
        res.status(403).json({
          success: false,
          message:
            "Only the traveller of a completed booking can review the guide.",
        });
        return;
      }

      const review = await Review.create({
        userId: user._id,
        bookingId: booking._id,
        guideId: booking.guideId,
        rating: body.rating,
        title: typeof body.title === "string" ? body.title.trim() : "",
        comment: body.comment.trim(),
        images: Array.isArray(body.images)
          ? body.images.map((image) => image.trim())
          : [],
      });

      res.status(201).json({
        success: true,
        message: "Review submitted successfully.",
        data: review,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        res.status(409).json({
          success: false,
          message: "A review already exists for this booking.",
        });
        return;
      }

      console.error("Create review error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to submit review.",
      });
    }
  }
);

// GET /api/reviews/guide/:guideId
// Public: list visible reviews for a guide.
router.get(
  "/guide/:guideId",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const guideId = getParam(req.params.guideId);

      if (!isValidId(guideId)) {
        res.status(400).json({
          success: false,
          message: "Invalid guide ID.",
        });
        return;
      }

      const guide = await User.findOne({
        _id: guideId,
        role: "guide",
        isActive: true,
        accountStatus: "active",
      }).select("_id");

      if (!guide) {
        res.status(404).json({
          success: false,
          message: "Guide not found.",
        });
        return;
      }

      const pagination = validPagination(req.query.page, req.query.limit);

      if (!pagination) {
        res.status(400).json({
          success: false,
          message: "Invalid pagination values.",
        });
        return;
      }

      const { page, limit } = pagination;
      const filter = {
        guideId: guide._id,
        isVisible: true,
      };

      const [reviews, total, summary] = await Promise.all([
        Review.find(filter)
          .select("-moderationReason -moderatedAt")
          .populate("userId", "name")
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Review.countDocuments(filter),

        Review.aggregate([
          { $match: filter },
          {
            $group: {
              _id: null,
              averageRating: { $avg: "$rating" },
              totalReviews: { $sum: 1 },
            },
          },
        ]),
      ]);

      res.status(200).json({
        success: true,
        data: {
          reviews,
          summary: {
            averageRating: Number(
              (summary[0]?.averageRating ?? 0).toFixed(1)
            ),
            totalReviews: total,
          },
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      console.error("Get guide reviews error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch guide reviews.",
      });
    }
  }
);

// GET /api/reviews/my
// List the authenticated traveller's reviews.
router.get(
  "/my",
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

      const user = await getActiveUser(req.uid);

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required.",
        });
        return;
      }

      const pagination = validPagination(req.query.page, req.query.limit);

      if (!pagination) {
        res.status(400).json({
          success: false,
          message: "Invalid pagination values.",
        });
        return;
      }

      const { page, limit } = pagination;
      const filter = { userId: user._id };

      const [reviews, total] = await Promise.all([
        Review.find(filter)
          .populate("guideId", "name")
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Review.countDocuments(filter),
      ]);

      res.status(200).json({
        success: true,
        data: {
          reviews,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      console.error("Get my reviews error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch your reviews.",
      });
    }
  }
);

// PATCH /api/reviews/:id
// Users can edit their own reviews.
router.patch(
  "/:id",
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

      const reviewId = getParam(req.params.id);

      if (!isValidId(reviewId)) {
        res.status(400).json({
          success: false,
          message: "Invalid review ID.",
        });
        return;
      }

      const user = await getActiveUser(req.uid);

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required.",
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

      const allowedFields = ["rating", "title", "comment", "images"];

      if (
        Object.keys(body).length === 0 ||
        Object.keys(body).some((key) => !allowedFields.includes(key)) ||
        (body.rating !== undefined && !validRating(body.rating)) ||
        (body.title !== undefined &&
          (typeof body.title !== "string" || body.title.length > 120)) ||
        (body.comment !== undefined &&
          (typeof body.comment !== "string" ||
            body.comment.trim().length < 10 ||
            body.comment.trim().length > 2000)) ||
        (body.images !== undefined && !validImages(body.images))
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid review update data.",
        });
        return;
      }

      const review = await Review.findOne({
        _id: reviewId,
        userId: user._id,
      });

      if (!review) {
        res.status(404).json({
          success: false,
          message: "Review not found.",
        });
        return;
      }

      if (body.rating !== undefined) review.rating = body.rating;

      if (typeof body.title === "string") {
        review.title = body.title.trim();
      }

      if (typeof body.comment === "string") {
        review.comment = body.comment.trim();
      }

      if (Array.isArray(body.images)) {
        review.images = body.images.map((image) => image.trim());
      }

      await review.save();

      res.status(200).json({
        success: true,
        message: "Review updated successfully.",
        data: review,
      });
    } catch (error) {
      console.error("Update review error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to update review.",
      });
    }
  }
);

// DELETE /api/reviews/:id
// Users can delete their own reviews.
router.delete(
  "/:id",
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

      const reviewId = getParam(req.params.id);

      if (!isValidId(reviewId)) {
        res.status(400).json({
          success: false,
          message: "Invalid review ID.",
        });
        return;
      }

      const user = await getActiveUser(req.uid);

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required.",
        });
        return;
      }

      const review = await Review.findOneAndDelete({
        _id: reviewId,
        userId: user._id,
      });

      if (!review) {
        res.status(404).json({
          success: false,
          message: "Review not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Review deleted successfully.",
      });
    } catch (error) {
      console.error("Delete review error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to delete review.",
      });
    }
  }
);

// PATCH /api/reviews/admin/:id/moderate
// Admins can hide or restore reviews.
router.patch(
  "/admin/:id/moderate",
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const reviewId = getParam(req.params.id);

      if (!isValidId(reviewId)) {
        res.status(400).json({
          success: false,
          message: "Invalid review ID.",
        });
        return;
      }

      const body: unknown = req.body;

      if (
        !isObject(body) ||
        Object.keys(body).some(
          (key) => !["isVisible", "moderationReason"].includes(key)
        ) ||
        typeof body.isVisible !== "boolean" ||
        (body.moderationReason !== undefined &&
          (typeof body.moderationReason !== "string" ||
            body.moderationReason.length > 500))
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid moderation data.",
        });
        return;
      }

      const review = await Review.findById(reviewId);

      if (!review) {
        res.status(404).json({
          success: false,
          message: "Review not found.",
        });
        return;
      }

      review.isVisible = body.isVisible;
      review.moderatedAt = new Date();
      review.moderationReason =
        typeof body.moderationReason === "string"
          ? body.moderationReason.trim()
          : "";

      await review.save();

      res.status(200).json({
        success: true,
        message: body.isVisible
          ? "Review restored successfully."
          : "Review hidden successfully.",
        data: review,
      });
    } catch (error) {
      console.error("Moderate review error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to moderate review.",
      });
    }
  }
);

export default router;
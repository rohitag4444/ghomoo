
import { Router, type Response } from "express";
import mongoose from "mongoose";

import requireAuth, {
  type AuthenticatedRequest,
} from "../middleware/auth";
import requireAdmin from "../middleware/requireAdmin";

import Booking from "../models/Booking";
import GuideProfile from "../models/GuideProfile";
import Location from "../models/Location";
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
    accountStatus: "active",
    isActive: true,
  });

const validPagination = (page: number, limit: number) =>
  Number.isInteger(page) &&
  page >= 1 &&
  Number.isInteger(limit) &&
  limit >= 1 &&
  limit <= 100;

const expirePendingBookings = async () => {
  await Booking.updateMany(
    {
      status: "pending",
      expiresAt: { $lte: new Date() },
    },
    {
      $set: { status: "expired" },
    }
  );
};

// POST /api/bookings
// Traveller creates a booking request for an approved guide.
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

      const traveller = await getActiveUser(req.uid);

      if (!traveller) {
        res.status(403).json({
          success: false,
          message: "An active user account is required.",
        });
        return;
      }

      if (traveller.role === "admin") {
        res.status(403).json({
          success: false,
          message: "Admin accounts cannot create traveller bookings.",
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
        "guideId",
        "locationId",
        "startTime",
        "endTime",
        "rateType",
        "participants",
        "specialRequests",
      ];

      if (
        Object.keys(body).some((key) => !allowedFields.includes(key)) ||
        !isValidId(body.guideId) ||
        !isValidId(body.locationId) ||
        typeof body.startTime !== "string" ||
        typeof body.endTime !== "string" ||
        !["hourly", "daily"].includes(String(body.rateType)) ||
        !Number.isInteger(body.participants) ||
        (body.participants as number) < 1 ||
        (body.participants as number) > 10000 ||
        (body.specialRequests !== undefined &&
          (typeof body.specialRequests !== "string" ||
            body.specialRequests.length > 1000))
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid booking data.",
        });
        return;
      }

      const startTime = new Date(body.startTime);
      const endTime = new Date(body.endTime);
      const now = new Date();

      if (
        Number.isNaN(startTime.getTime()) ||
        Number.isNaN(endTime.getTime()) ||
        startTime <= now ||
        endTime <= startTime
      ) {
        res.status(400).json({
          success: false,
          message: "Provide valid future start and end times.",
        });
        return;
      }

      const durationMs = endTime.getTime() - startTime.getTime();

      if (durationMs > 30 * 24 * 60 * 60 * 1000) {
        res.status(400).json({
          success: false,
          message: "A booking cannot exceed 30 days.",
        });
        return;
      }

      const guide = await User.findOne({
        _id: body.guideId,
        role: "guide",
        accountStatus: "active",
        isActive: true,
      });

      if (!guide) {
        res.status(404).json({
          success: false,
          message: "Active guide not found.",
        });
        return;
      }

      if (String(guide._id) === String(traveller._id)) {
        res.status(400).json({
          success: false,
          message: "You cannot book yourself.",
        });
        return;
      }

      const guideProfile = await GuideProfile.findOne({
        userId: guide._id,
        verificationStatus: "approved",
        isAvailable: true,
      });

      if (!guideProfile) {
        res.status(400).json({
          success: false,
          message: "This guide is not currently available for booking.",
        });
        return;
      }

      const location = await Location.findOne({
        _id: body.locationId,
        isActive: true,
      });

      if (!location) {
        res.status(404).json({
          success: false,
          message: "Active location not found.",
        });
        return;
      }

      const rateType = body.rateType as "hourly" | "daily";

      const unitPrice =
        rateType === "hourly"
          ? guideProfile.hourlyRate
          : guideProfile.dailyRate;

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        res.status(400).json({
          success: false,
          message: `This guide has not configured a valid ${rateType} rate.`,
        });
        return;
      }

      const durationUnits =
        rateType === "hourly"
          ? Math.ceil(durationMs / (60 * 60 * 1000))
          : Math.ceil(durationMs / (24 * 60 * 60 * 1000));

      const totalPrice = Math.round(unitPrice * durationUnits * 100) / 100;

      if (!Number.isFinite(totalPrice) || totalPrice > 100000000) {
        res.status(400).json({
          success: false,
          message: "Booking total exceeds the allowed limit.",
        });
        return;
      }

      await expirePendingBookings();

      const booking = await Booking.create({
        travellerId: traveller._id,
        guideId: guide._id,
        locationId: location._id,
        startTime,
        endTime,
        participants: body.participants as number,
        unitPrice,
        totalPrice,
        currencyCode: location.currencyCode,
        rateType,
        status: "pending",
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
        specialRequests:
          typeof body.specialRequests === "string"
            ? body.specialRequests.trim()
            : "",
      });

      res.status(201).json({
        success: true,
        message: "Booking request created successfully.",
        data: booking,
      });
    } catch (error) {
      console.error("Create booking error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to create booking.",
      });
    }
  }
);

// GET /api/bookings/my
// Traveller's own booking history.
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

      const traveller = await getActiveUser(req.uid);

      if (!traveller) {
        res.status(403).json({
          success: false,
          message: "An active user account is required.",
        });
        return;
      }

      await expirePendingBookings();

      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 20);

      if (!validPagination(page, limit)) {
        res.status(400).json({
          success: false,
          message: "Invalid pagination values.",
        });
        return;
      }

      const filter = { travellerId: traveller._id };

      const [bookings, total] = await Promise.all([
        Booking.find(filter)
          .populate("guideId", "name profilePhotoUrl")
          .populate("locationId", "name slug country countryCode")
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Booking.countDocuments(filter),
      ]);

      res.status(200).json({
        success: true,
        data: bookings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      console.error("List traveller bookings error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch bookings.",
      });
    }
  }
);

// GET /api/bookings/guide
// Requests assigned to the authenticated guide.
router.get(
  "/guide",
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

      const guide = await getActiveUser(req.uid);

      if (!guide || guide.role !== "guide") {
        res.status(403).json({
          success: false,
          message: "An active guide account is required.",
        });
        return;
      }

      await expirePendingBookings();

      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 20);

      if (!validPagination(page, limit)) {
        res.status(400).json({
          success: false,
          message: "Invalid pagination values.",
        });
        return;
      }

      const filter: Record<string, unknown> = {
        guideId: guide._id,
      };

      if (req.query.status !== undefined) {
        const statuses = [
          "pending",
          "confirmed",
          "declined",
          "cancelled",
          "completed",
          "expired",
        ];

        if (
          typeof req.query.status !== "string" ||
          !statuses.includes(req.query.status)
        ) {
          res.status(400).json({
            success: false,
            message: "Invalid booking status.",
          });
          return;
        }

        filter.status = req.query.status;
      }

      const [bookings, total] = await Promise.all([
        Booking.find(filter)
          .populate("travellerId", "name profilePhotoUrl")
          .populate("locationId", "name slug country countryCode")
          .sort({ startTime: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Booking.countDocuments(filter),
      ]);

      res.status(200).json({
        success: true,
        data: bookings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      console.error("List guide bookings error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch guide bookings.",
      });
    }
  }
);

// GET /api/bookings/admin/all
// Admin-only booking list.
router.get(
  "/admin/all",
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.uid) {
        res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
        return;
      }

      const admin = await User.findOne({
        firebaseUid: req.uid,
        role: "admin",
        accountStatus: "active",
        isActive: true,
      });

      if (!admin) {
        res.status(403).json({
          success: false,
          message: "An active admin account is required.",
        });
        return;
      }

      await expirePendingBookings();

      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 20);

      if (!validPagination(page, limit)) {
        res.status(400).json({
          success: false,
          message: "Invalid pagination values.",
        });
        return;
      }

      const filter: Record<string, unknown> = {};

      if (req.query.status !== undefined) {
        const statuses = [
          "pending",
          "confirmed",
          "declined",
          "cancelled",
          "completed",
          "expired",
        ];

        if (
          typeof req.query.status !== "string" ||
          !statuses.includes(req.query.status)
        ) {
          res.status(400).json({
            success: false,
            message: "Invalid booking status.",
          });
          return;
        }

        filter.status = req.query.status;
      }

      const [bookings, total] = await Promise.all([
        Booking.find(filter)
          .populate("travellerId", "name email")
          .populate("guideId", "name email")
          .populate("locationId", "name country countryCode")
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Booking.countDocuments(filter),
      ]);

      res.status(200).json({
        success: true,
        data: bookings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      console.error("Admin booking list error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch bookings.",
      });
    }
  }
);

// GET /api/bookings/:id
// Traveller, assigned guide or admin can view a booking.
router.get(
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

      const id = getParam(req.params.id);

      if (!isValidId(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid booking ID.",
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

      const filter: Record<string, unknown> = { _id: id };

      if (user.role !== "admin") {
        filter.$or = [
          { travellerId: user._id },
          { guideId: user._id },
        ];
      }

      const booking = await Booking.findOne(filter)
        .populate("travellerId", "name profilePhotoUrl")
        .populate("guideId", "name profilePhotoUrl")
        .populate("locationId", "name slug country countryCode")
        .lean();

      if (!booking) {
        res.status(404).json({
          success: false,
          message: "Booking not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: booking,
      });
    } catch (error) {
      console.error("Get booking error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch booking.",
      });
    }
  }
);

// PATCH /api/bookings/:id/respond
// Only the assigned guide may accept or decline a pending request.
router.patch(
  "/:id/respond",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    let failureStatus = 500;
    let failureMessage = "Unable to process booking response.";

    const session = await mongoose.startSession();

    try {
      if (!req.uid) {
        res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
        return;
      }

      const id = getParam(req.params.id);

      if (!isValidId(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid booking ID.",
        });
        return;
      }

      const body: unknown = req.body;

      if (
        !isObject(body) ||
        Object.keys(body).some((key) => key !== "decision") ||
        (body.decision !== "accepted" && body.decision !== "declined")
      ) {
        res.status(400).json({
          success: false,
          message: 'Decision must be "accepted" or "declined".',
        });
        return;
      }

      const guide = await getActiveUser(req.uid);

      if (!guide || guide.role !== "guide") {
        res.status(403).json({
          success: false,
          message: "An active guide account is required.",
        });
        return;
      }

      const guideProfile = await GuideProfile.findOne({
        userId: guide._id,
        verificationStatus: "approved",
        isAvailable: true,
      });

      if (!guideProfile) {
        res.status(403).json({
          success: false,
          message: "An approved, available guide profile is required.",
        });
        return;
      }

      await expirePendingBookings();

      let updatedBooking: unknown = null;
      const decision = body.decision;

      await session.withTransaction(async () => {
        const now = new Date();

        const booking = await Booking.findOne({
          _id: id,
          guideId: guide._id,
          status: "pending",
          expiresAt: { $gt: now },
        }).session(session);

        if (!booking) {
          failureStatus = 409;
          failureMessage =
            "Booking request is no longer pending, has expired, or does not belong to this guide.";
          throw new Error("BOOKING_RESPONSE_FAILED");
        }

        if (decision === "accepted") {
          // Write to the shared guide profile inside the transaction.
          // Concurrent acceptance attempts for the same guide will conflict
          // on this document, causing the transaction to retry on MongoDB
          // deployments that support transactions.
          await GuideProfile.updateOne(
            {
              _id: guideProfile._id,
              verificationStatus: "approved",
              isAvailable: true,
            },
            {
              $set: { updatedAt: now },
            },
            { session }
          );

          const overlap = await Booking.findOne({
            _id: { $ne: booking._id },
            guideId: guide._id,
            status: "confirmed",
            startTime: { $lt: booking.endTime },
            endTime: { $gt: booking.startTime },
          }).session(session);

          if (overlap) {
            failureStatus = 409;
            failureMessage =
              "This guide already has a confirmed booking that overlaps this time slot.";
            throw new Error("BOOKING_RESPONSE_FAILED");
          }
        }

        const result = await Booking.findOneAndUpdate(
          {
            _id: booking._id,
            guideId: guide._id,
            status: "pending",
            expiresAt: { $gt: now },
          },
          {
            $set: {
              status: decision === "accepted" ? "confirmed" : "declined",
              respondedAt: now,
            },
          },
          {
            new: true,
            runValidators: true,
            session,
          }
        );

        if (!result) {
          failureStatus = 409;
          failureMessage = "Booking request has already been processed.";
          throw new Error("BOOKING_RESPONSE_FAILED");
        }

        updatedBooking = result;
      });

      res.status(200).json({
        success: true,
        message:
          decision === "accepted"
            ? "Booking accepted successfully."
            : "Booking declined successfully.",
        data: updatedBooking,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "BOOKING_RESPONSE_FAILED"
      ) {
        res.status(failureStatus).json({
          success: false,
          message: failureMessage,
        });
        return;
      }

      console.error("Respond to booking error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to process booking response.",
      });
    } finally {
      await session.endSession();
    }
  }
);

// PATCH /api/bookings/:id/cancel
// Traveller can cancel their own pending or future confirmed booking.
router.patch(
  "/:id/cancel",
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

      const id = getParam(req.params.id);

      if (!isValidId(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid booking ID.",
        });
        return;
      }

      const body: unknown = req.body;

      if (
        body !== undefined &&
        (!isObject(body) ||
          Object.keys(body).some((key) => key !== "reason") ||
          (body.reason !== undefined &&
            (typeof body.reason !== "string" || body.reason.length > 500)))
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid cancellation request.",
        });
        return;
      }

      const traveller = await getActiveUser(req.uid);

      if (!traveller) {
        res.status(403).json({
          success: false,
          message: "An active user account is required.",
        });
        return;
      }

      const reason =
        isObject(body) && typeof body.reason === "string"
          ? body.reason.trim()
          : "";

      const now = new Date();

      const booking = await Booking.findOneAndUpdate(
        {
          _id: id,
          travellerId: traveller._id,
          startTime: { $gt: now },
          status: { $in: ["pending", "confirmed"] },
        },
        {
          $set: {
            status: "cancelled",
            cancelledAt: now,
            cancellationReason: reason,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!booking) {
        res.status(409).json({
          success: false,
          message:
            "Booking not found, already processed, or no longer eligible for cancellation.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Booking cancelled successfully.",
        data: booking,
      });
    } catch (error) {
      console.error("Cancel booking error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to cancel booking.",
      });
    }
  }
);

// PATCH /api/bookings/:id/complete
// The assigned guide can complete a confirmed booking after its end time.
router.patch(
  "/:id/complete",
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

      const id = getParam(req.params.id);

      if (!isValidId(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid booking ID.",
        });
        return;
      }

      const guide = await getActiveUser(req.uid);

      if (!guide || guide.role !== "guide") {
        res.status(403).json({
          success: false,
          message: "An active guide account is required.",
        });
        return;
      }

     const now = new Date();

const booking = await Booking.findOneAndUpdate(
  {
    _id: id,
    guideId: guide._id,
    status: "confirmed",
    endTime: { $lte: now },
  },
  {
    $set: {
      status: "completed",
    },
  },
  {
    new: true,
    runValidators: true,
  }
);

if (!booking) {
  res.status(409).json({
    success: false,
    message:
      "Booking not found, already processed, or the confirmed booking has not ended.",
  });
  return;
}

      res.status(200).json({
        success: true,
        message: "Booking marked as completed.",
        data: booking,
      });
    } catch (error) {
      console.error("Complete booking error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to complete booking.",
      });
    }
  }
);

export default router;

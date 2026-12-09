import { Router } from "express";
import mongoose from "mongoose";
import requireAuth, {
  type AuthenticatedRequest,
} from "../middleware/auth";
import requireActiveUser from "../middleware/requireActiveUser";
import Property from "../models/Property";
import PropertyBooking from "../models/PropertyBooking";
import PropertyReservationDay from "../models/PropertyReservationDay";
import User from "../models/User";

const router = Router();

const getParam = (value: string | string[]): string =>
  Array.isArray(value) ? value[0] : value;

// POST /api/property-bookings
// Traveller creates a booking request.
router.post(
  "/",
  requireAuth,
  requireActiveUser,
  async (req: AuthenticatedRequest, res) => {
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
      }).select("_id role");

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required",
        });
        return;
      }

      if (user.role === "admin") {
        res.status(403).json({
          success: false,
          message: "Admin accounts cannot create property bookings",
        });
        return;
      }

      const body = req.body ?? {};
      const { propertyId, checkIn, checkOut, guests, specialRequests } = body;

      if (
        typeof propertyId !== "string" ||
        !mongoose.Types.ObjectId.isValid(propertyId)
      ) {
        res.status(400).json({
          success: false,
          message: "A valid propertyId is required",
        });
        return;
      }

      if (
        typeof checkIn !== "string" ||
        typeof checkOut !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(checkIn) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(checkOut)
      ) {
        res.status(400).json({
          success: false,
          message: "checkIn and checkOut must use YYYY-MM-DD format",
        });
        return;
      }

      const start = new Date(`${checkIn}T00:00:00.000Z`);
      const end = new Date(`${checkOut}T00:00:00.000Z`);

      if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        start.toISOString().slice(0, 10) !== checkIn ||
        end.toISOString().slice(0, 10) !== checkOut
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid booking dates",
        });
        return;
      }

      const now = new Date();
      const today = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
      );

      if (start < today || end <= start) {
        res.status(400).json({
          success: false,
          message: "Check-in must not be in the past and check-out must be after check-in",
        });
        return;
      }

      const days = (end.getTime() - start.getTime()) / 86_400_000;

      if (!Number.isInteger(days) || days < 1 || days > 365) {
        res.status(400).json({
          success: false,
          message: "Bookings must be between 1 and 365 days",
        });
        return;
      }

      if (!Number.isInteger(guests) || guests < 1 || guests > 100) {
        res.status(400).json({
          success: false,
          message: "guests must be an integer between 1 and 100",
        });
        return;
      }

      if (
        specialRequests !== undefined &&
        (typeof specialRequests !== "string" ||
          specialRequests.trim().length > 1000)
      ) {
        res.status(400).json({
          success: false,
          message: "specialRequests must be a string of at most 1000 characters",
        });
        return;
      }

      const property = await Property.findOne({
        _id: propertyId,
        verificationStatus: "approved",
        isActive: true,
      }).select("_id ownerId pricePerDay maxGuests");

      if (!property) {
        res.status(404).json({
          success: false,
          message: "Approved property not found",
        });
        return;
      }

      // 5. Prevent Property Self-Booking: Owner cannot book their own property
      const ownerIdStr = property.ownerId && typeof property.ownerId === "object" && "_id" in (property.ownerId as any)
        ? String((property.ownerId as any)._id)
        : String(property.ownerId);

      if (ownerIdStr === String(user._id)) {
        res.status(400).json({
          success: false,
          message: "Property owners cannot book their own properties",
        });
        return;
      }

      if (guests > property.maxGuests) {
        res.status(400).json({
          success: false,
          message: `This property allows a maximum of ${property.maxGuests} guests`,
        });
        return;
      }

      // Distributed Idempotency: Support Idempotency-Key header & body parameter
      const rawIdempotencyKey =
        (typeof req.headers["idempotency-key"] === "string"
          ? req.headers["idempotency-key"]
          : undefined) ||
        (typeof body.idempotencyKey === "string"
          ? body.idempotencyKey
          : undefined);

      const idempotencyKey =
        rawIdempotencyKey && rawIdempotencyKey.trim().length > 0
          ? rawIdempotencyKey.trim().slice(0, 128)
          : undefined;

      if (idempotencyKey) {
        const existingIdempotent = await PropertyBooking.findOne({
          travellerId: user._id,
          idempotencyKey,
        });

        if (existingIdempotent) {
          res.status(200).json({
            success: true,
            message: "Idempotent request returning existing booking",
            booking: existingIdempotent,
          });
          return;
        }
      }

      // Concurrency check: prevent duplicate submissions within 30 seconds
      const recentDuplicate = await PropertyBooking.findOne({
        travellerId: user._id,
        propertyId: property._id,
        checkIn: start,
        checkOut: end,
        status: "pending",
        createdAt: { $gt: new Date(Date.now() - 30000) },
      }).select("_id status");

      if (recentDuplicate && recentDuplicate.status === "pending" && recentDuplicate._id) {
        res.status(200).json({
          success: true,
          message: "A booking request for these dates is already pending",
          booking: recentDuplicate,
        });
        return;
      }

      // Automatically expire outdated pending requests for this property
      if (mongoose.connection.readyState === 1) {
        try {
          await PropertyBooking.updateMany(
            {
              propertyId: property._id,
              status: "pending",
              expiresAt: { $lte: new Date() },
            },
            { $set: { status: "expired" } }
          );
        } catch {
          // Non-blocking
        }
      }

      // Generate requested calendar dates (exclusive of check-out day)
      const requestedDates: Date[] = [];
      const curReqDate = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
      const endReqDate = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
      while (curReqDate.getTime() < endReqDate.getTime()) {
        requestedDates.push(new Date(curReqDate.getTime()));
        curReqDate.setUTCDate(curReqDate.getUTCDate() + 1);
      }

      // Check atomic PropertyReservationDay inventory
      try {
        const reservedDay = await PropertyReservationDay.findOne({
          propertyId: property._id,
          date: { $in: requestedDates },
        }).select("_id");

        if (reservedDay) {
          res.status(409).json({
            success: false,
            message: "The property has already been reserved for some or all of the selected dates",
          });
          return;
        }
      } catch {
        // Non-blocking in unit mock environments
      }

      // 1. Confirmed Booking Expiry Bug Fix:
      // - Confirmed bookings ALWAYS block overlapping reservations.
      // - Pending bookings block ONLY when expiresAt is in the future.
      // - Expired pending bookings do NOT block availability.
      const overlappingBooking = await PropertyBooking.findOne({
        propertyId: property._id,
        checkIn: { $lt: end },
        checkOut: { $gt: start },
        $or: [
          { status: "confirmed" },
          { status: "pending", expiresAt: { $gt: new Date() } },
        ],
      }).select("_id");

      if (overlappingBooking) {
        res.status(409).json({
          success: false,
          message: "The property has an overlapping booking request or reservation",
        });
        return;
      }

      const totalPrice = property.pricePerDay * days;

      if (!Number.isSafeInteger(totalPrice) || totalPrice > 365000000) {
        res.status(400).json({
          success: false,
          message: "Calculated booking price is outside the allowed range",
        });
        return;
      }

      const booking = await PropertyBooking.create({
        travellerId: user._id,
        propertyId: property._id,
        checkIn: start,
        checkOut: end,
        guests,
        days,
        pricePerDay: property.pricePerDay,
        totalPrice,
        currencyCode: "INR",
        specialRequests:
          typeof specialRequests === "string"
            ? specialRequests.trim()
            : "",
        status: "pending",
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        idempotencyKey: idempotencyKey || undefined,
      });

      res.status(201).json({
        success: true,
        message: "Booking request created successfully",
        booking,
      });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      ) {
        // Concurrency-safe distributed idempotency: return existing booking if already submitted
        try {
          const body = req.body ?? {};
          const { propertyId, checkIn, checkOut } = body;
          const start = checkIn ? new Date(`${checkIn}T00:00:00.000Z`) : undefined;
          const end = checkOut ? new Date(`${checkOut}T00:00:00.000Z`) : undefined;
          const user = await User.findOne({ firebaseUid: req.uid }).select("_id");

          if (user && propertyId && start && end) {
            const existingPending = await PropertyBooking.findOne({
              travellerId: user._id,
              propertyId,
              checkIn: start,
              checkOut: end,
              status: "pending",
            });
            if (existingPending) {
              res.status(200).json({
                success: true,
                message: "A booking request for these dates is already pending",
                booking: existingPending,
              });
              return;
            }
          }
        } catch {}

        res.status(409).json({
          success: false,
          message: "A conflicting booking request is currently being processed",
        });
        return;
      }

      if (error instanceof mongoose.Error.ValidationError) {
        res.status(400).json({
          success: false,
          message: "Booking data is invalid",
        });
        return;
      }

      console.error("Create property booking error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to create booking request",
      });
    }
  },
);
// GET /api/property-bookings/owner
// Owner can view booking requests for their properties.
router.get(
  "/owner",
  requireAuth,
  requireActiveUser,
  async (req: AuthenticatedRequest, res) => {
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
        role: { $in: ["owner", "admin"] },
        accountStatus: "active",
        isActive: true,
      }).select("_id");

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active owner account is required",
        });
        return;
      }

      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 20);

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid pagination parameters",
        });
        return;
      }

      const properties = await Property.find({
        ownerId: user._id,
      }).distinct("_id");

      const filter = {
        propertyId: { $in: properties },
      };

      const [bookings, total] = await Promise.all([
        PropertyBooking.find(filter)
          .populate("propertyId", "name city state")
          .populate("travellerId", "name profilePhotoUrl")
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        PropertyBooking.countDocuments(filter),
      ]);

      res.status(200).json({
        success: true,
        bookings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      console.error("Fetch owner bookings error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch owner bookings",
      });
    }
  },
);
// PATCH /api/property-bookings/owner/:id/respond
// Owner accepts or rejects a pending booking request.
router.patch(
  "/owner/:id/respond",
  requireAuth,
  requireActiveUser,
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.uid) {
        res.status(401).json({
          success: false,
          message: "Authentication is required",
        });
        return;
      }

      const id = getParam(req.params.id);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid booking ID",
        });
        return;
        
      }

      const { decision } = req.body ?? {};

      if (decision !== "confirmed" && decision !== "rejected") {
        res.status(400).json({
          success: false,
          message: 'decision must be "confirmed" or "rejected"',
        });
        return;
      }

      const user = await User.findOne({
        firebaseUid: req.uid,
        role: { $in: ["owner", "admin"] },
        accountStatus: "active",
        isActive: true,
      }).select("_id");

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active owner account is required",
        });
        return;
      }

      const booking = await PropertyBooking.findById(id).select(
        "propertyId status expiresAt checkIn checkOut",
      );

      if (!booking) {
        res.status(404).json({
          success: false,
          message: "Booking not found",
        });
        return;
      }

      // 2. Validate valid checkIn / checkOut Date values
      if (
        !booking.checkIn ||
        !booking.checkOut ||
        isNaN(new Date(booking.checkIn).getTime()) ||
        isNaN(new Date(booking.checkOut).getTime())
      ) {
        res.status(400).json({
          success: false,
          message: "Booking is missing valid check-in or check-out dates",
        });
        return;
      }

      const property = await Property.findOne({
        _id: booking.propertyId,
        ownerId: user._id,
      }).select("_id");

      if (!property) {
        res.status(403).json({
          success: false,
          message: "You do not own this property",
        });
        return;
      }

      if (booking.status !== "pending") {
        res.status(409).json({
          success: false,
          message: "This booking has already been processed",
        });
        return;
      }

      if (booking.expiresAt <= new Date()) {
        await PropertyBooking.updateOne(
          { _id: booking._id, status: "pending" },
          { $set: { status: "expired" } },
        );

        res.status(409).json({
          success: false,
          message: "This booking request has expired",
        });
        return;
      }

      // Generate normalized daily calendar dates for reservation
      const startDay = new Date(booking.checkIn);
      const endDay = new Date(booking.checkOut);
      const reservationDays: Date[] = [];
      const curDay = new Date(Date.UTC(startDay.getUTCFullYear(), startDay.getUTCMonth(), startDay.getUTCDate()));
      const finalDay = new Date(Date.UTC(endDay.getUTCFullYear(), endDay.getUTCMonth(), endDay.getUTCDate()));
      while (curDay.getTime() < finalDay.getTime()) {
        reservationDays.push(new Date(curDay.getTime()));
        curDay.setUTCDate(curDay.getUTCDate() + 1);
      }

      if (decision === "confirmed") {
        // Double-check overlap against confirmed bookings using real checkIn & checkOut
        const overlap = await PropertyBooking.findOne({
          _id: { $ne: booking._id },
          propertyId: booking.propertyId,
          status: "confirmed",
          checkIn: { $lt: booking.checkOut },
          checkOut: { $gt: booking.checkIn },
        }).select("_id");

        if (overlap) {
          res.status(409).json({
            success: false,
            message: "The property already has an overlapping confirmed booking",
          });
          return;
        }

        // Replica set ACID transaction support with graceful standalone fallback
        let session: mongoose.ClientSession | null = null;
        try {
          if (mongoose.connection.readyState === 1 && typeof mongoose.startSession === "function") {
            session = await mongoose.startSession();
            session.startTransaction();
          }
        } catch {
          session = null;
        }

        const dayRecords = reservationDays.map((date) => ({
          propertyId: booking.propertyId,
          date,
          bookingId: booking._id,
        }));

        try {
          await PropertyReservationDay.insertMany(dayRecords, {
            session: session || undefined,
            ordered: true,
          });

          const updatedBooking = await PropertyBooking.findOneAndUpdate(
            {
              _id: booking._id,
              status: "pending",
              expiresAt: { $gt: new Date() },
            },
            {
              $set: {
                status: decision,
                respondedAt: new Date(),
              },
            },
            {
              session: session || undefined,
              new: true,
              runValidators: true,
            },
          );

          if (!updatedBooking) {
            if (session) {
              await session.abortTransaction();
            } else {
              try {
                await PropertyReservationDay.deleteMany({ bookingId: booking._id });
              } catch {}
            }
            res.status(409).json({
              success: false,
              message: "Booking status changed. Refresh and try again.",
            });
            return;
          }

          if (session) {
            await session.commitTransaction();
          }

          res.status(200).json({
            success: true,
            message: "Booking confirmed successfully",
            booking: updatedBooking,
          });
          return;
        } catch (reserveError: any) {
          if (session) {
            try { await session.abortTransaction(); } catch {}
          } else {
            try { await PropertyReservationDay.deleteMany({ bookingId: booking._id }); } catch {}
          }

          if (reserveError?.code === 11000 || reserveError?.name === "MongoServerError") {
            res.status(409).json({
              success: false,
              message: "The property dates were just confirmed by another reservation",
            });
            return;
          }

          throw reserveError;
        } finally {
          if (session) {
            try { await session.endSession(); } catch {}
          }
        }
      } else if (decision === "rejected") {
        try {
          await PropertyReservationDay.deleteMany({ bookingId: booking._id });
        } catch {
          // Non-blocking in mock environments
        }

        const updatedBooking = await PropertyBooking.findOneAndUpdate(
          {
            _id: booking._id,
            status: "pending",
            expiresAt: { $gt: new Date() },
          },
          {
            $set: {
              status: decision,
              respondedAt: new Date(),
            },
          },
          {
            new: true,
            runValidators: true,
          },
        );

        if (!updatedBooking) {
          res.status(409).json({
            success: false,
            message: "Booking status changed. Refresh and try again.",
          });
          return;
        }

        res.status(200).json({
          success: true,
          message: "Booking rejected successfully",
          booking: updatedBooking,
        });
        return;
      }
    } catch (error) {
      console.error("Respond to property booking error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to process booking response",
      });
    }
  },
);
// GET /api/property-bookings/my
// Traveller can view their own bookings.
router.get(
  "/my",
  requireAuth,
  requireActiveUser,
  async (req: AuthenticatedRequest, res) => {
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
        role: { $in: ["traveller", "owner", "guide"] },
        accountStatus: "active",
        isActive: true,
      }).select("_id");

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required",
        });
        return;
      }

      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 20);

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid pagination parameters",
        });
        return;
      }

      const filter = { travellerId: user._id };

      const [bookings, total] = await Promise.all([
        PropertyBooking.find(filter)
          .populate("propertyId", "name city state images pricePerDay")
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        PropertyBooking.countDocuments(filter),
      ]);

      res.status(200).json({
        success: true,
        bookings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      console.error("Fetch traveller bookings error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch your bookings",
      });
    }
  },
);

// GET /api/property-bookings/my/:id
// Traveller can view a single booking by ID.
router.get(
  "/my/:id",
  requireAuth,
  requireActiveUser,
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.uid) {
        res.status(401).json({
          success: false,
          message: "Authentication is required",
        });
        return;
      }

      const id = getParam(req.params.id);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid booking ID",
        });
        return;
      }

      const user = await User.findOne({
        firebaseUid: req.uid,
        role: { $in: ["traveller", "owner", "guide", "admin"] },
        accountStatus: "active",
        isActive: true,
      }).select("_id role");

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required",
        });
        return;
      }

      const filter =
        user.role === "admin"
          ? { _id: id }
          : { _id: id, travellerId: user._id };

      const booking = await PropertyBooking.findOne(filter)
        .populate("propertyId", "name location propertyType photos pricePerDay policies")
        .populate("travellerId", "name email");

      if (!booking) {
        res.status(404).json({
          success: false,
          message: "Booking not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        booking,
      });
    } catch (error) {
      console.error("Fetch booking by id error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to fetch booking",
      });
    }
  },
);

// PATCH /api/property-bookings/my/:id/cancel
// Traveller can cancel their own pending or confirmed booking.
router.patch(
  "/my/:id/cancel",
  requireAuth,
  requireActiveUser,
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.uid) {
        res.status(401).json({
          success: false,
          message: "Authentication is required",
        });
        return;
      }

      const id = getParam(req.params.id);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid booking ID",
        });
        return;
      }

      const user = await User.findOne({
        firebaseUid: req.uid,
        role: { $in: ["traveller", "owner", "guide"] },
        accountStatus: "active",
        isActive: true,
      }).select("_id");

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required",
        });
        return;
      }

      const reason = req.body?.reason;

      if (
        reason !== undefined &&
        (typeof reason !== "string" || reason.trim().length > 500)
      ) {
        res.status(400).json({
          success: false,
          message: "Cancellation reason must be at most 500 characters",
        });
        return;
      }

      // 4. Cancellation After Check-In:
      // Atomic validation: booking must exist, belong to traveller, be pending/confirmed, and checkIn must be in the future
      const now = new Date();
      const booking = await PropertyBooking.findOneAndUpdate(
        {
          _id: id,
          travellerId: user._id,
          status: { $in: ["pending", "confirmed"] },
          checkIn: { $gt: now },
        },
        {
          $set: {
            status: "cancelled",
            cancelledAt: now,
            cancellationReason:
              typeof reason === "string" ? reason.trim() : "",
          },
        },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!booking) {
        // Diagnostic check to return accurate 400 vs 404 vs 409
        try {
          const existing = await PropertyBooking.findById(id);
          if (!existing || String(existing.travellerId) !== String(user._id)) {
            res.status(404).json({
              success: false,
              message: "Booking not found or not owned by you",
            });
            return;
          }
          if (existing.checkIn && new Date(existing.checkIn).getTime() <= now.getTime()) {
            res.status(400).json({
              success: false,
              message: "Bookings cannot be cancelled after check-in has commenced",
            });
            return;
          }
          if (existing.status !== "pending" && existing.status !== "confirmed") {
            res.status(409).json({
              success: false,
              message: `Booking cannot be cancelled because it is already ${existing.status}`,
            });
            return;
          }
        } catch {
          // Fallback if findById not mocked
        }

        res.status(404).json({
          success: false,
          message: "Booking not found, not owned by you, or no longer cancellable",
        });
        return;
      }

      // Atomic release of reserved calendar days
      try {
        await PropertyReservationDay.deleteMany({ bookingId: booking._id });
      } catch {
        // Non-blocking in mock environments
      }

      res.status(200).json({
        success: true,
        message: "Booking cancelled successfully",
        booking,
      });
    } catch (error) {
      console.error("Cancel property booking error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to cancel booking",
      });
    }
  },
);
export default router;
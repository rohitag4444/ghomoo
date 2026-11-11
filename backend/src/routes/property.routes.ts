
import { Router } from "express";
import mongoose from "mongoose";
import requireAuth, {
  type AuthenticatedRequest,
} from "../middleware/auth";
import requireActiveUser from "../middleware/requireActiveUser";
import requireAdmin from "../middleware/requireAdmin";
import Property from "../models/Property";
import PropertyBooking from "../models/PropertyBooking";
import User from "../models/User";

const router = Router();

const propertyTypes = [
  "homestay",
  "pg",
  "guest_house",
  "private_room",
  "budget_hotel",
  "hostel",
  "hotel",
  "resort",
  "villa",
  "cottage",
  "apartment",
  "heritage",
  "other",
] as const;

const getParam = (value: string | string[]): string =>
  Array.isArray(value) ? value[0] : value;

// GET /api/properties
// Public: list approved and active properties.
router.get("/", async (req, res) => {
  try {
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
        message: "Page must be >= 1 and limit must be between 1 and 100",
      });
      return;
    }

    const filter: Record<string, unknown> = {
      verificationStatus: "approved",
      isActive: true,
    };

    if (typeof req.query.city === "string" && req.query.city.trim()) {
      if (req.query.city.trim().length > 100) {
        res.status(400).json({
          success: false,
          message: "City must be at most 100 characters",
        });
        return;
      }

      filter.city = {
        $regex: req.query.city.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    if (typeof req.query.propertyType === "string") {
      if (
        !propertyTypes.includes(
          req.query.propertyType as (typeof propertyTypes)[number],
        )
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid propertyType",
        });
        return;
      }

      filter.propertyType = req.query.propertyType;
    }

    if (req.query.maxPrice !== undefined) {
      const maxPrice = Number(req.query.maxPrice);

      if (!Number.isFinite(maxPrice) || maxPrice < 0) {
        res.status(400).json({
          success: false,
          message: "maxPrice must be a non-negative number",
        });
        return;
      }

      filter.pricePerDay = { $lte: maxPrice };
    }

    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const search = req.query.search.trim();

      if (search.length > 100) {
        res.status(400).json({
          success: false,
          message: "Search must be at most 100 characters",
        });
        return;
      }

      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } },
        { city: { $regex: escaped, $options: "i" } },
      ];
    }

    const [properties, total] = await Promise.all([
      Property.find(filter)
        .select("-ownerId -verificationNote")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Property.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      properties,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Fetch properties error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch properties",
    });
  }
});

// GET /api/properties/owner/me
// Owner-only: list the current owner's properties.
router.get(
  "/owner/me",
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
      });

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required",
        });
        return;
      }

      if (user.role === "traveller") {
        user.role = "owner";
        await user.save();
      } else if (user.role !== "owner" && user.role !== "admin") {
        res.status(403).json({
          success: false,
          message: "An active owner account is required",
        });
        return;
      }

      const properties = await Property.find({ ownerId: user._id })
        .sort({ createdAt: -1 })
        .lean();

      res.status(200).json({
        success: true,
        count: properties.length,
        properties,
      });
    } catch (error) {
      console.error("Fetch owner properties error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to fetch owner properties",
      });
    }
  },
);

// GET /api/properties/owner/stats
// Owner-only: get aggregated dashboard statistics for owned properties.
router.get(
  "/owner/stats",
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
          message: "An active account is required",
        });
        return;
      }

      const properties = await Property.find({ ownerId: user._id }).select(
        "_id verificationStatus pricePerDay"
      );

      const propertyIds = properties.map((p) => p._id);
      const totalProperties = properties.length;
      const approvedProperties = properties.filter(
        (p) => p.verificationStatus === "approved"
      ).length;
      const pendingProperties = properties.filter(
        (p) => p.verificationStatus === "pending"
      ).length;

      const bookings = await PropertyBooking.find({
        propertyId: { $in: propertyIds },
      }).select("status totalPrice");

      const totalBookings = bookings.length;
      const pendingBookings = bookings.filter(
        (b) => b.status === "pending"
      ).length;
      const confirmedBookings = bookings.filter(
        (b) => b.status === "confirmed"
      ).length;
      const totalEarnings = bookings
        .filter((b) => b.status === "confirmed")
        .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

      res.status(200).json({
        success: true,
        stats: {
          totalProperties,
          approvedProperties,
          pendingProperties,
          totalBookings,
          pendingBookings,
          confirmedBookings,
          totalEarnings,
        },
      });
    } catch (error) {
      console.error("Fetch owner property stats error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to calculate property statistics",
      });
    }
  },
);

// GET /api/properties/:id
// Public: fetch one approved and active property.
router.get("/:id", async (req, res) => {
  try {
    const id = getParam(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid property ID",
      });
      return;
    }

    const property = await Property.findOne({
      _id: id,
      verificationStatus: "approved",
      isActive: true,
    })
      .select("-ownerId -verificationNote")
      .lean();

    if (!property) {
      res.status(404).json({
        success: false,
        message: "Property not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      property,
    });
  } catch (error) {
    console.error("Fetch property error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch property",
    });
  }
});

// POST /api/properties
// Owner-only: submit a property for admin approval.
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
      });

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required",
        });
        return;
      }

      if (user.role === "traveller") {
        user.role = "owner";
        await user.save();
      } else if (user.role !== "owner" && user.role !== "admin") {
        res.status(403).json({
          success: false,
          message: "An active owner account is required",
        });
        return;
      }

      const body = req.body ?? {};

      const requiredStrings = [
        "name",
        "propertyType",
        "description",
        "address",
        "city",
        "state",
      ] as const;

      for (const field of requiredStrings) {
        if (typeof body[field] !== "string" || !body[field].trim()) {
          res.status(400).json({
            success: false,
            message: `${field} is required`,
          });
          return;
        }
      }

      if (
        body.name.trim().length < 2 ||
        body.name.trim().length > 150 ||
        body.description.trim().length > 5000 ||
        body.address.trim().length > 500 ||
        body.city.trim().length > 100 ||
        body.state.trim().length > 100
      ) {
        res.status(400).json({
          success: false,
          message: "One or more property fields exceed their allowed length",
        });
        return;
      }

      if (
        !propertyTypes.includes(
          body.propertyType as (typeof propertyTypes)[number],
        )
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid propertyType",
        });
        return;
      }

      if (
        typeof body.pricePerDay !== "number" ||
        !Number.isFinite(body.pricePerDay) ||
        body.pricePerDay < 0 ||
        body.pricePerDay > 1000000
      ) {
        res.status(400).json({
          success: false,
          message: "pricePerDay must be a number between 0 and 1000000",
        });
        return;
      }

      if (
        !Number.isInteger(body.maxGuests) ||
        body.maxGuests < 1 ||
        body.maxGuests > 100
      ) {
        res.status(400).json({
          success: false,
          message: "maxGuests must be an integer between 1 and 100",
        });
        return;
      }

      const amenities = body.amenities ?? [];
      const images = body.images ?? [];

      if (
        !Array.isArray(amenities) ||
        amenities.length > 100 ||
        !amenities.every(
          (item: unknown) =>
            typeof item === "string" &&
            item.trim().length > 0 &&
            item.trim().length <= 100,
        )
      ) {
        res.status(400).json({
          success: false,
          message: "amenities must contain at most 100 valid strings",
        });
        return;
      }

      if (
        !Array.isArray(images) ||
        images.length > 30 ||
        !images.every(
          (item: unknown) =>
            typeof item === "string" &&
            item.trim().length > 0 &&
            item.trim().length <= 2048,
        )
      ) {
        res.status(400).json({
          success: false,
          message: "images must contain at most 30 valid strings",
        });
        return;
      }

      const property = await Property.create({
        ownerId: user._id,
        name: body.name.trim(),
        propertyType: body.propertyType,
        description: body.description.trim(),
        address: body.address.trim(),
        city: body.city.trim(),
        state: body.state.trim(),
        country:
          typeof body.country === "string" && body.country.trim()
            ? body.country.trim()
            : "India",
        postalCode:
          typeof body.postalCode === "string"
            ? body.postalCode.trim()
            : "",
        pricePerDay: body.pricePerDay,
        maxGuests: body.maxGuests,
        amenities: amenities.map((item: string) => item.trim()),
        images: images.map((item: string) => item.trim()),
        contactPhone:
          typeof body.contactPhone === "string"
            ? body.contactPhone.trim()
            : "",
            checkInTime:
  typeof body.checkInTime === "string"
    ? body.checkInTime
    : "12:00",

checkOutTime:
  typeof body.checkOutTime === "string"
    ? body.checkOutTime
    : "11:00",
        verificationStatus: "pending",
        isActive: true,
      });

      res.status(201).json({
        success: true,
        message: "Property submitted for admin approval",
        property,
      });
    } catch (error) {
      console.error("Create property error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to create property",
      });
    }
  },
);

// GET /api/properties/admin/properties
// Admin-only: list all properties with optional status filter.
router.get(
  "/admin/properties",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const { status } = req.query;
      const query: Record<string, unknown> = {};
      if (
        status &&
        status !== "all" &&
        ["pending", "approved", "rejected"].includes(status as string)
      ) {
        query.verificationStatus = status;
      }
      const properties = await Property.find(query)
        .populate("ownerId", "name email profilePhotoUrl")
        .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        count: properties.length,
        properties,
      });
    } catch (error) {
      console.error("Admin fetch properties error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to fetch properties",
      });
    }
  }
);

// GET /api/properties/admin/pending
// Admin-only: list pending properties awaiting evaluation.
router.get(
  "/admin/pending",
  requireAuth,
  requireAdmin,
  async (_req, res) => {
    try {
      const properties = await Property.find({
        verificationStatus: "pending",
      })
        .populate("ownerId", "name email profilePhotoUrl")
        .sort({ createdAt: 1 });

      res.status(200).json({
        success: true,
        count: properties.length,
        properties,
      });
    } catch (error) {
      console.error("Admin fetch pending properties error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to fetch pending properties",
      });
    }
  }
);

// PATCH /api/properties/:id/review
// Admin-only: approve or reject a property.
router.patch(
  "/:id/review",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const id = getParam(req.params.id);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid property ID",
        });
        return;
      }

      const { decision, note } = req.body ?? {};

      if (decision !== "approved" && decision !== "rejected") {
        res.status(400).json({
          success: false,
          message: 'decision must be "approved" or "rejected"',
        });
        return;
      }

      if (
        note !== undefined &&
        (typeof note !== "string" || note.trim().length > 500)
      ) {
        res.status(400).json({
          success: false,
          message: "note must be a string of at most 500 characters",
        });
        return;
      }

      if (decision === "rejected" && (!note || !note.trim())) {
        res.status(400).json({
          success: false,
          message: "A rejection reason is required",
        });
        return;
      }

      const property = await Property.findOneAndUpdate(
        { _id: id, verificationStatus: "pending" },
        {
          $set: {
            verificationStatus: decision,
            verificationNote: typeof note === "string" ? note.trim() : "",
          },
        },
        { new: true, runValidators: true },
      );

      if (!property) {
        const existing = await Property.findById(id).select(
          "_id verificationStatus",
        );

        res.status(existing ? 409 : 404).json({
          success: false,
          message: existing
            ? "Property has already been reviewed"
            : "Property not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: `Property ${decision} successfully`,
        property,
      });
    } catch (error) {
      console.error("Review property error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to review property",
      });
    }
  },
);
// PATCH /api/properties/owner/:id
// Owner-only: update their own property.
router.patch(
  "/owner/:id",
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
          message: "Invalid property ID",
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
          message: "An active user account is required",
        });
        return;
      }

      if (user.role === "traveller") {
        user.role = "owner";
        await user.save();
      } else if (user.role !== "owner" && user.role !== "admin") {
        res.status(403).json({
          success: false,
          message: "An active owner account is required",
        });
        return;
      }

      const body = req.body ?? {};

      const allowedFields = [
        "name",
        "propertyType",
        "description",
        "address",
        "city",
        "state",
        "country",
        "postalCode",
        "pricePerDay",
        "maxGuests",
        "amenities",
        "images",
        "contactPhone",
        "checkInTime",
        "checkOutTime",
      ];

      const unknownFields = Object.keys(body).filter(
        (field) => !allowedFields.includes(field),
      );

      if (unknownFields.length > 0) {
        res.status(400).json({
          success: false,
          message: `Unsupported field(s): ${unknownFields.join(", ")}`,
        });
        return;
      }

      const updates: Record<string, unknown> = {};

      for (const field of [
        "name",
        "description",
        "address",
        "city",
        "state",
        "country",
        "postalCode",
        "contactPhone",
        "checkInTime",
        "checkOutTime",
      ]) {
        if (field in body) {
          if (typeof body[field] !== "string") {
            res.status(400).json({
              success: false,
              message: `${field} must be a string`,
            });
            return;
          }

          updates[field] = body[field].trim();
        }
      }

      if ("name" in updates) {
        const name = updates.name as string;
        if (name.length < 2 || name.length > 150) {
          res.status(400).json({
            success: false,
            message: "Name must be between 2 and 150 characters",
          });
          return;
        }
      }

      if ("description" in updates && (updates.description as string).length > 5000) {
        res.status(400).json({
          success: false,
          message: "Description must not exceed 5000 characters",
        });
        return;
      }

      for (const field of ["address", "city", "state", "country", "postalCode", "contactPhone"] as const) {
        const value = updates[field];
        if (typeof value === "string" && value.length > 500) {
          res.status(400).json({
            success: false,
            message: `${field} is too long`,
          });
          return;
        }
      }

      if ("propertyType" in body) {
        if (
          typeof body.propertyType !== "string" ||
          !propertyTypes.includes(
            body.propertyType as (typeof propertyTypes)[number],
          )
        ) {
          res.status(400).json({
            success: false,
            message: "Invalid propertyType",
          });
          return;
        }

        updates.propertyType = body.propertyType;
      }

      if ("pricePerDay" in body) {
        if (
          typeof body.pricePerDay !== "number" ||
          !Number.isFinite(body.pricePerDay) ||
          body.pricePerDay < 0 ||
          body.pricePerDay > 1000000
        ) {
          res.status(400).json({
            success: false,
            message: "pricePerDay must be between 0 and 1000000",
          });
          return;
        }

        updates.pricePerDay = body.pricePerDay;
      }

      if ("maxGuests" in body) {
        if (
          !Number.isInteger(body.maxGuests) ||
          body.maxGuests < 1 ||
          body.maxGuests > 100
        ) {
          res.status(400).json({
            success: false,
            message: "maxGuests must be an integer between 1 and 100",
          });
          return;
        }

        updates.maxGuests = body.maxGuests;
      }

      if ("amenities" in body) {
        if (
          !Array.isArray(body.amenities) ||
          body.amenities.length > 100 ||
          !body.amenities.every(
            (item: unknown) =>
              typeof item === "string" &&
              item.trim().length > 0 &&
              item.trim().length <= 100,
          )
        ) {
          res.status(400).json({
            success: false,
            message: "amenities must contain at most 100 valid strings",
          });
          return;
        }

        updates.amenities = body.amenities.map((item: string) => item.trim());
      }

      if ("images" in body) {
        if (
          !Array.isArray(body.images) ||
          body.images.length > 30 ||
          !body.images.every(
            (item: unknown) =>
              typeof item === "string" &&
              item.trim().length > 0 &&
              item.trim().length <= 2048,
          )
        ) {
          res.status(400).json({
            success: false,
            message: "images must contain at most 30 valid strings",
          });
          return;
        }

        updates.images = body.images.map((item: string) => item.trim());
      }

      for (const field of ["checkInTime", "checkOutTime"] as const) {
        if (field in updates && !/^([01]\d|2[0-3]):[0-5]\d$/.test(updates[field] as string)) {
          res.status(400).json({
            success: false,
            message: `${field} must use HH:mm format`,
          });
          return;
        }
      }

      if (Object.keys(updates).length === 0) {
        res.status(400).json({
          success: false,
          message: "Provide at least one valid field to update",
        });
        return;
      }

      const property = await Property.findOneAndUpdate(
        {
          _id: id,
          ownerId: user._id,
        },
        {
          $set: {
            ...updates,
            verificationStatus: "pending",
            verificationNote: "",
          },
        },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!property) {
        res.status(404).json({
          success: false,
          message: "Property not found or you do not own this property",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Property updated and submitted for review",
        property,
      });
    } catch (error) {
      console.error("Update owner property error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to update property",
      });
    }
  },
);

export default router;


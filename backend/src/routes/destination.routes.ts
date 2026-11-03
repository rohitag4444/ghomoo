import { Router } from "express";
import mongoose from "mongoose";
import requireAuth, {
  type AuthenticatedRequest,
} from "../middleware/auth";
import requireAdmin from "../middleware/requireAdmin";
import Destination from "../models/Destination";
import Location from "../models/Location";
import User from "../models/User";

const router = Router();

const categories = [
  "heritage",
  "nature",
  "adventure",
  "food",
  "religious",
  "shopping",
  "entertainment",
  "other",
] as const;

const priceLevels = ["free", "budget", "moderate", "premium"] as const;

const months = [
  "january", "february", "march", "april",
  "may", "june", "july", "august",
  "september", "october", "november", "december",
];

const getParam = (value: string | string[]): string =>
  Array.isArray(value) ? value[0] : value;

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === 11000;

// GET /api/destinations
// Public: list active destinations with pagination and filters.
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

    const filter: Record<string, unknown> = { isActive: true };

    if (typeof req.query.locationId === "string") {
      if (!mongoose.Types.ObjectId.isValid(req.query.locationId)) {
        res.status(400).json({
          success: false,
          message: "Invalid locationId",
        });
        return;
      }

      filter.locationId = req.query.locationId;
    }

    if (typeof req.query.category === "string") {
      if (!categories.includes(req.query.category as (typeof categories)[number])) {
        res.status(400).json({
          success: false,
          message: "Invalid destination category",
        });
        return;
      }

      filter.category = req.query.category;
    }

    if (typeof req.query.featured === "string") {
      if (!["true", "false"].includes(req.query.featured)) {
        res.status(400).json({
          success: false,
          message: "featured must be true or false",
        });
        return;
      }

      if (req.query.featured === "true") {
        filter.isFeatured = true;
      }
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
        { shortDescription: { $regex: escaped, $options: "i" } },
        { tags: { $regex: escaped, $options: "i" } },
      ];
    }

    const [destinations, total] = await Promise.all([
      Destination.find(filter)
        .select("-createdBy")
        .populate("locationId", "name slug country countryCode state")
        .sort({ isFeatured: -1, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Destination.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      destinations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Fetch destinations error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch destinations",
    });
  }
});

// GET /api/destinations/:id
// Public: get one active destination.
router.get("/:id", async (req, res) => {
  try {
    const id = getParam(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid destination ID",
      });
      return;
    }

    const destination = await Destination.findOne({
      _id: id,
      isActive: true,
    })
      .select("-createdBy")
      .populate("locationId", "name slug country countryCode state")
      .lean();

    if (!destination) {
      res.status(404).json({
        success: false,
        message: "Destination not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      destination,
    });
  } catch (error) {
    console.error("Fetch destination error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch destination",
    });
  }
});

// POST /api/destinations
// Admin-only: create destination.
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const authReq = req as AuthenticatedRequest;
    const uid = authReq.uid;

    if (!uid) {
      res.status(401).json({
        success: false,
        message: "Authenticated user not found",
      });
      return;
    }

    const user = await User.findOne({ firebaseUid: uid })
      .select("_id role accountStatus isActive")
      .lean();

    if (!user || user.role !== "admin" || user.accountStatus !== "active" || !user.isActive) {
      res.status(403).json({
        success: false,
        message: "An active admin account is required",
      });
      return;
    }

    const body = req.body ?? {};
    const {
      name,
      slug,
      locationId,
      shortDescription,
      description,
      images = [],
      category,
      tags = [],
      bestTimeToVisit = [],
      estimatedVisitDurationMinutes,
      priceLevel = "free",
      isFeatured = false,
    } = body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 150
    ) {
      res.status(400).json({
        success: false,
        message: "Name is required and must be at most 150 characters",
      });
      return;
    }

    if (
      typeof slug !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim()) ||
      slug.trim().length > 180
    ) {
      res.status(400).json({
        success: false,
        message: "Slug must contain lowercase letters, numbers, and hyphens",
      });
      return;
    }

    if (
      typeof locationId !== "string" ||
      !mongoose.Types.ObjectId.isValid(locationId)
    ) {
      res.status(400).json({
        success: false,
        message: "A valid locationId is required",
      });
      return;
    }

    const location = await Location.findOne({
      _id: locationId,
      isActive: true,
    }).select("_id");

    if (!location) {
      res.status(400).json({
        success: false,
        message: "Location does not exist or is inactive",
      });
      return;
    }

    if (
      typeof shortDescription !== "string" ||
      !shortDescription.trim() ||
      shortDescription.trim().length > 300
    ) {
      res.status(400).json({
        success: false,
        message: "Short description is required and must be at most 300 characters",
      });
      return;
    }

    if (
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 10000
    ) {
      res.status(400).json({
        success: false,
        message: "Description is required and must be at most 10000 characters",
      });
      return;
    }

    if (
      typeof category !== "string" ||
      !categories.includes(category as (typeof categories)[number])
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid destination category",
      });
      return;
    }

    if (
      !Number.isInteger(estimatedVisitDurationMinutes) ||
      estimatedVisitDurationMinutes < 15 ||
      estimatedVisitDurationMinutes > 10080
    ) {
      res.status(400).json({
        success: false,
        message: "Visit duration must be between 15 and 10080 minutes",
      });
      return;
    }

    if (!Array.isArray(images) || images.length > 20 ||
        !images.every((item: unknown) =>
          typeof item === "string" && item.trim().length > 0 && item.length <= 2048
        )) {
      res.status(400).json({
        success: false,
        message: "Images must be an array of at most 20 non-empty strings",
      });
      return;
    }

    if (!Array.isArray(tags) || tags.length > 30 ||
        !tags.every((item: unknown) =>
          typeof item === "string" && item.trim().length > 0 && item.length <= 40
        )) {
      res.status(400).json({
        success: false,
        message: "Tags must be an array of at most 30 strings",
      });
      return;
    }

    if (!Array.isArray(bestTimeToVisit) ||
        !bestTimeToVisit.every((month: unknown) =>
          typeof month === "string" && months.includes(month.toLowerCase())
        )) {
      res.status(400).json({
        success: false,
        message: "bestTimeToVisit must contain valid month names",
      });
      return;
    }

    if (
      typeof priceLevel !== "string" ||
      !priceLevels.includes(priceLevel as (typeof priceLevels)[number])
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid priceLevel",
      });
      return;
    }

    if (typeof isFeatured !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isFeatured must be a boolean",
      });
      return;
    }

    const destination = await Destination.create({
      name: name.trim(),
      slug: slug.trim(),
      locationId,
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      images: images.map((item: string) => item.trim()),
  category: category as
  | "heritage"
  | "nature"
  | "adventure"
  | "food"
  | "religious"
  | "shopping"
  | "entertainment"
  | "other",
      tags: tags.map((item: string) => item.trim().toLowerCase()),
      bestTimeToVisit: bestTimeToVisit.map((month: string) => month.toLowerCase()),
      estimatedVisitDurationMinutes,
   priceLevel: priceLevel as
  | "free"
  | "budget"
  | "moderate"
  | "premium",
      isFeatured,
      createdBy: user._id,
    });

    res.status(201).json({
      success: true,
      message: "Destination created successfully",
      destination,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        message: "A destination with this slug already exists in this location",
      });
      return;
    }

    console.error("Create destination error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create destination",
    });
  }
});

// PATCH /api/destinations/:id
// Admin-only: update destination fields.
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = getParam(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid destination ID",
      });
      return;
    }

    const allowedFields = [
      "name",
      "slug",
      "locationId",
      "shortDescription",
      "description",
      "images",
      "category",
      "tags",
      "bestTimeToVisit",
      "estimatedVisitDurationMinutes",
      "priceLevel",
      "isFeatured",
      "isActive",
    ];

    const body = req.body ?? {};
    const unknownFields = Object.keys(body).filter(
      (field) => !allowedFields.includes(field),
    );

    if (unknownFields.length) {
      res.status(400).json({
        success: false,
        message: `Unsupported field(s): ${unknownFields.join(", ")}`,
      });
      return;
    }

    const updates: Record<string, unknown> = {};

    if ("name" in body) {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 150) {
        res.status(400).json({ success: false, message: "Invalid name" });
        return;
      }
      updates.name = body.name.trim();
    }

    if ("slug" in body) {
      if (typeof body.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug.trim()) || body.slug.trim().length > 180) {
        res.status(400).json({ success: false, message: "Invalid slug" });
        return;
      }
      updates.slug = body.slug.trim();
    }

    if ("locationId" in body) {
      if (typeof body.locationId !== "string" || !mongoose.Types.ObjectId.isValid(body.locationId)) {
        res.status(400).json({ success: false, message: "Invalid locationId" });
        return;
      }

      const location = await Location.findOne({ _id: body.locationId, isActive: true }).select("_id");
      if (!location) {
        res.status(400).json({ success: false, message: "Location does not exist or is inactive" });
        return;
      }
      updates.locationId = body.locationId;
    }

    if ("shortDescription" in body) {
      if (typeof body.shortDescription !== "string" || !body.shortDescription.trim() || body.shortDescription.trim().length > 300) {
        res.status(400).json({ success: false, message: "Invalid shortDescription" });
        return;
      }
      updates.shortDescription = body.shortDescription.trim();
    }

    if ("description" in body) {
      if (typeof body.description !== "string" || !body.description.trim() || body.description.trim().length > 10000) {
        res.status(400).json({ success: false, message: "Invalid description" });
        return;
      }
      updates.description = body.description.trim();
    }

    if ("category" in body) {
      if (typeof body.category !== "string" || !categories.includes(body.category as (typeof categories)[number])) {
        res.status(400).json({ success: false, message: "Invalid category" });
        return;
      }
      updates.category = body.category;
    }

    if ("estimatedVisitDurationMinutes" in body) {
      if (!Number.isInteger(body.estimatedVisitDurationMinutes) || body.estimatedVisitDurationMinutes < 15 || body.estimatedVisitDurationMinutes > 10080) {
        res.status(400).json({ success: false, message: "Invalid estimatedVisitDurationMinutes" });
        return;
      }
      updates.estimatedVisitDurationMinutes = body.estimatedVisitDurationMinutes;
    }

    if ("priceLevel" in body) {
      if (typeof body.priceLevel !== "string" || !priceLevels.includes(body.priceLevel as (typeof priceLevels)[number])) {
        res.status(400).json({ success: false, message: "Invalid priceLevel" });
        return;
      }
      updates.priceLevel = body.priceLevel;
    }

    if ("isFeatured" in body || "isActive" in body) {
      for (const field of ["isFeatured", "isActive"] as const) {
        if (field in body) {
          if (typeof body[field] !== "boolean") {
            res.status(400).json({ success: false, message: `${field} must be a boolean` });
            return;
          }
          updates[field] = body[field];
        }
      }
    }

    if ("images" in body) {
      if (!Array.isArray(body.images) || body.images.length > 20 ||
          !body.images.every((item: unknown) => typeof item === "string" && item.trim().length > 0 && item.length <= 2048)) {
        res.status(400).json({ success: false, message: "Invalid images" });
        return;
      }
      updates.images = body.images.map((item: string) => item.trim());
    }

    if ("tags" in body) {
      if (!Array.isArray(body.tags) || body.tags.length > 30 ||
          !body.tags.every((item: unknown) => typeof item === "string" && item.trim().length > 0 && item.length <= 40)) {
        res.status(400).json({ success: false, message: "Invalid tags" });
        return;
      }
      updates.tags = body.tags.map((item: string) => item.trim().toLowerCase());
    }

    if ("bestTimeToVisit" in body) {
      if (!Array.isArray(body.bestTimeToVisit) ||
          !body.bestTimeToVisit.every((month: unknown) => typeof month === "string" && months.includes(month.toLowerCase()))) {
        res.status(400).json({ success: false, message: "Invalid bestTimeToVisit" });
        return;
      }
      updates.bestTimeToVisit = body.bestTimeToVisit.map((month: string) => month.toLowerCase());
    }

    if (!Object.keys(updates).length) {
      res.status(400).json({
        success: false,
        message: "Provide at least one valid field to update",
      });
      return;
    }

    const destination = await Destination.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true },
    )
      .select("-createdBy")
      .populate("locationId", "name slug country countryCode state");

    if (!destination) {
      res.status(404).json({
        success: false,
        message: "Destination not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Destination updated successfully",
      destination,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        message: "A destination with this slug already exists in this location",
      });
      return;
    }

    console.error("Update destination error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update destination",
    });
  }
});

// DELETE /api/destinations/:id
// Admin-only soft delete.
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = getParam(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid destination ID",
      });
      return;
    }

    const destination = await Destination.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true, runValidators: true },
    )
      .select("_id name slug isActive");

    if (!destination) {
      res.status(404).json({
        success: false,
        message: "Destination not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Destination deactivated successfully",
      destination,
    });
  } catch (error) {
    console.error("Deactivate destination error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to deactivate destination",
    });
  }
});

export default router;
import { Router } from "express";
import mongoose from "mongoose";
import requireAuth from "../middleware/auth";
import requireAdmin from "../middleware/requireAdmin";
import Location from "../models/Location";

const router = Router();

// GET /api/locations
// Public API: list active locations with optional filters.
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
      isActive: true,
    };

    if (typeof req.query.countryCode === "string") {
      const countryCode = req.query.countryCode.trim().toUpperCase();

      if (!/^[A-Z]{2}$/.test(countryCode)) {
        res.status(400).json({
          success: false,
          message: "countryCode must be a valid two-letter code",
        });
        return;
      }

      filter.countryCode = countryCode;
    }

    if (typeof req.query.state === "string" && req.query.state.trim()) {
      filter.state = {
        $regex: `^${req.query.state.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      };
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

      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.name = { $regex: escapedSearch, $options: "i" };
    }

    const [locations, total] = await Promise.all([
      Location.find(filter)
        .select("name slug country countryCode state timezone currencyCode")
        .sort({ countryCode: 1, state: 1, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Location.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      locations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Fetch locations error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch locations",
    });
  }
});

// GET /api/locations/:id
// Public API: fetch one active location by MongoDB ID.
router.get("/:id", async (req, res) => {
  try {
    const id = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid location ID",
      });
      return;
    }

    const location = await Location.findOne({
      _id: id,
      isActive: true,
    })
      .select("name slug country countryCode state timezone currencyCode")
      .lean();

    if (!location) {
      res.status(404).json({
        success: false,
        message: "Location not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      location,
    });
  } catch (error) {
    console.error("Fetch location error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch location",
    });
  }
});

// POST /api/locations
// Admin-only: create a location.
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      name,
      slug,
      country,
      countryCode,
      state,
      timezone,
      currencyCode,
    } = req.body ?? {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Name is required and must be at most 100 characters",
      });
      return;
    }

    if (
      typeof slug !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim()) ||
      slug.trim().length > 120
    ) {
      res.status(400).json({
        success: false,
        message: "Slug must contain lowercase letters, numbers, and hyphens",
      });
      return;
    }

    if (
      typeof country !== "string" ||
      !country.trim() ||
      country.trim().length > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Country is required and must be at most 100 characters",
      });
      return;
    }

    if (
      typeof countryCode !== "string" ||
      !/^[A-Za-z]{2}$/.test(countryCode.trim())
    ) {
      res.status(400).json({
        success: false,
        message: "Country code must be two letters",
      });
      return;
    }

    if (
      state !== undefined &&
      (typeof state !== "string" || state.trim().length > 100)
    ) {
      res.status(400).json({
        success: false,
        message: "State must be a string of at most 100 characters",
      });
      return;
    }

    if (
      typeof timezone !== "string" ||
      !timezone.trim() ||
      timezone.trim().length > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Timezone is required",
      });
      return;
    }

    if (
      typeof currencyCode !== "string" ||
      !/^[A-Za-z]{3}$/.test(currencyCode.trim())
    ) {
      res.status(400).json({
        success: false,
        message: "Currency code must be three letters",
      });
      return;
    }

    const location = await Location.create({
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      country: country.trim(),
      countryCode: countryCode.trim().toUpperCase(),
      state: typeof state === "string" ? state.trim() : "",
      timezone: timezone.trim(),
      currencyCode: currencyCode.trim().toUpperCase(),
    });

    res.status(201).json({
      success: true,
      message: "Location created successfully",
      location,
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
        message: "A location with this country and slug already exists",
      });
      return;
    }

    console.error("Create location error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create location",
    });
  }
});

// PATCH /api/locations/:id
// Admin-only: update location fields.
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid location ID",
      });
      return;
    }

    const allowedFields = [
      "name",
      "slug",
      "country",
      "countryCode",
      "state",
      "timezone",
      "currencyCode",
      "isActive",
    ];

    const body = req.body ?? {};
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

    for (const field of ["name", "country", "state", "timezone"] as const) {
      if (field in body) {
        if (
          typeof body[field] !== "string" ||
          body[field].trim().length > (field === "timezone" ? 100 : 100)
        ) {
          res.status(400).json({
            success: false,
            message: `${field} must be a valid string of at most 100 characters`,
          });
          return;
        }

        if (field !== "state" && body[field].trim().length === 0) {
          res.status(400).json({
            success: false,
            message: `${field} cannot be empty`,
          });
          return;
        }

        updates[field] = body[field].trim();
      }
    }

    if ("slug" in body) {
      if (
        typeof body.slug !== "string" ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug.trim()) ||
        body.slug.trim().length > 120
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid slug",
        });
        return;
      }

      updates.slug = body.slug.trim().toLowerCase();
    }

    if ("countryCode" in body) {
      if (
        typeof body.countryCode !== "string" ||
        !/^[A-Za-z]{2}$/.test(body.countryCode.trim())
      ) {
        res.status(400).json({
          success: false,
          message: "Country code must be two letters",
        });
        return;
      }

      updates.countryCode = body.countryCode.trim().toUpperCase();
    }

    if ("currencyCode" in body) {
      if (
        typeof body.currencyCode !== "string" ||
        !/^[A-Za-z]{3}$/.test(body.currencyCode.trim())
      ) {
        res.status(400).json({
          success: false,
          message: "Currency code must be three letters",
        });
        return;
      }

      updates.currencyCode = body.currencyCode.trim().toUpperCase();
    }

    if ("isActive" in body) {
      if (typeof body.isActive !== "boolean") {
        res.status(400).json({
          success: false,
          message: "isActive must be a boolean",
        });
        return;
      }

      updates.isActive = body.isActive;
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: "Provide at least one valid field to update",
      });
      return;
    }

    const location = await Location.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!location) {
      res.status(404).json({
        success: false,
        message: "Location not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Location updated successfully",
      location,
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
        message: "A location with this country and slug already exists",
      });
      return;
    }

    console.error("Update location error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update location",
    });
  }
});

export default router;
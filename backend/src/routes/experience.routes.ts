import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import requireAuth, {
type AuthenticatedRequest,
} from "../middleware/auth";
import requireAdmin from "../middleware/requireAdmin";
import Experience from "../models/Experience";
import Location from "../models/Location";
import Destination from "../models/Destination";
import User from "../models/User";
import GuideProfile from "../models/GuideProfile";
import requireApprovedGuide, {
  type GuideRequest,
} from "../middleware/requireApprovedGuide";

const router = Router();

const CATEGORIES = [
"food",
"adventure",
"heritage",
"nature",
"culture",
"nightlife",
"workshop",
"guided-tour",
"other",
] as const;

const ALLOWED_CURRENCIES = /^[A-Z]{3}$/;

const isObject = (value: unknown): value is Record<string, unknown> =>
typeof value === "object" && value !== null && !Array.isArray(value);

const isValidId = (value: unknown): value is string =>
typeof value === "string" && mongoose.Types.ObjectId.isValid(value);

const isNonEmptyString = (
value: unknown,
maxLength: number
): value is string =>
typeof value === "string" &&
value.trim().length > 0 &&
value.trim().length <= maxLength;

const isValidNumber = (
value: unknown,
min: number,
max: number
): value is number =>
typeof value === "number" &&
Number.isFinite(value) &&
value >= min &&
value <= max;

const isStringArray = (
value: unknown,
maxItems: number,
maxLength: number
): value is string[] =>
Array.isArray(value) &&
value.length <= maxItems &&
value.every(
(item) =>
typeof item === "string" &&
item.trim().length > 0 &&
item.trim().length <= maxLength
);

const isDuplicateKeyError = (error: unknown): boolean =>
isObject(error) && error.code === 11000;

const getParam = (value: unknown): string | undefined =>
typeof value === "string" ? value : undefined;

const publicExperienceQuery = () => ({
isActive: true,
});

async function getActiveAdmin(
req: AuthenticatedRequest
): Promise<InstanceType<typeof User> | null> {
if (!req.uid) return null;

const user = await User.findOne({ firebaseUid: req.uid });

if (!user || user.isActive !== true || user.role !== "admin") {
return null;
}

return user;
}

// GET /api/experiences
// Public: list and filter active experiences.
router.get("/", async (req: Request, res: Response): Promise<void> => {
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
    message: "page must be >= 1 and limit must be between 1 and 100.",
  });
  return;
}

const filter: Record<string, unknown> = publicExperienceQuery();

if (req.query.locationId !== undefined) {
  const locationId = req.query.locationId;

  if (!isValidId(locationId)) {
    res.status(400).json({
      success: false,
      message: "Invalid locationId.",
    });
    return;
  }

  filter.locationId = new mongoose.Types.ObjectId(locationId);
}

if (req.query.destinationId !== undefined) {
  const destinationId = req.query.destinationId;

  if (!isValidId(destinationId)) {
    res.status(400).json({
      success: false,
      message: "Invalid destinationId.",
    });
    return;
  }

  filter.destinationId = new mongoose.Types.ObjectId(destinationId);
}

if (req.query.category !== undefined) {
  const category = req.query.category;

  if (
    typeof category !== "string" ||
    !CATEGORIES.includes(category as (typeof CATEGORIES)[number])
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid experience category.",
    });
    return;
  }

  filter.category = category;
}

if (req.query.featured !== undefined) {
  if (
    req.query.featured !== "true" &&
    req.query.featured !== "false"
  ) {
    res.status(400).json({
      success: false,
      message: "featured must be true or false.",
    });
    return;
  }

  filter.isFeatured = req.query.featured === "true";
}

if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
  const minPrice =
    req.query.minPrice === undefined
      ? 0
      : Number(req.query.minPrice);

  const maxPrice =
    req.query.maxPrice === undefined
      ? 10000000
      : Number(req.query.maxPrice);

  if (
    !isValidNumber(minPrice, 0, 10000000) ||
    !isValidNumber(maxPrice, 0, 10000000) ||
    minPrice > maxPrice
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid price range.",
    });
    return;
  }

  filter.price = { $gte: minPrice, $lte: maxPrice };
}

if (req.query.search !== undefined) {
  const search = req.query.search;

  if (
    typeof search !== "string" ||
    search.trim().length === 0 ||
    search.trim().length > 100
  ) {
    res.status(400).json({
      success: false,
      message: "Search must contain 1–100 characters.",
    });
    return;
  }

  const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  filter.$or = [
    { title: { $regex: escapedSearch, $options: "i" } },
    { shortDescription: { $regex: escapedSearch, $options: "i" } },
    { tags: { $regex: escapedSearch, $options: "i" } },
  ];
}

const [experiences, total] = await Promise.all([
  Experience.find(filter)
    .select("-createdBy")
    .populate("locationId", "name slug country countryCode state currencyCode")
    .populate("destinationId", "name slug")
    .sort({ isFeatured: -1, createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean(),

  Experience.countDocuments(filter),
]);

res.status(200).json({
  success: true,
  data: experiences,
  pagination: {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  },
});


} catch (error) {
console.error("List experiences error:", error);


res.status(500).json({
  success: false,
  message: "Unable to fetch experiences.",
});


}
});

// GET /api/experiences/guide/my
// List experiences owned by the authenticated approved guide
router.get(
  "/guide/my",
  requireAuth,
  requireApprovedGuide,
  async (req: GuideRequest, res: Response): Promise<void> => {
    try {
      const guideUser = req.guideUser;
      if (!guideUser) {
        res.status(403).json({
          success: false,
          message: "Approved guide access required.",
        });
        return;
      }

      const experiences = await Experience.find({
        createdBy: guideUser._id,
      })
        .populate("locationId", "name slug country countryCode")
        .populate("destinationId", "name slug")
        .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        data: experiences,
        count: experiences.length,
      });
    } catch (error) {
      console.error("Fetch guide experiences error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to fetch guide experiences.",
      });
    }
  },
);

// GET /api/experiences/:id
// Public: fetch one active experience.
router.get("/:id", async (req: Request, res: Response): Promise<void> => {
try {
const id = getParam(req.params.id);


if (!isValidId(id)) {
  res.status(400).json({
    success: false,
    message: "Invalid experience ID.",
  });
  return;
}

const experience = await Experience.findOne({
  _id: id,
  ...publicExperienceQuery(),
})
  .select("-createdBy")
  .populate("locationId", "name slug country countryCode state currencyCode")
  .populate("destinationId", "name slug")
  .lean();

if (!experience) {
  res.status(404).json({
    success: false,
    message: "Experience not found.",
  });
  return;
}

res.status(200).json({
  success: true,
  data: experience,
});


} catch (error) {
console.error("Get experience error:", error);


res.status(500).json({
  success: false,
  message: "Unable to fetch experience.",
});


}
});

// POST /api/experiences
// Admin or approved guide: create an experience.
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

      const user = await User.findOne({
        firebaseUid: req.uid,
        accountStatus: "active",
        isActive: true,
      });

      if (!user) {
        res.status(403).json({
          success: false,
          message: "An active user account is required.",
        });
        return;
      }

      let isGuide = false;
      let guideProfile = null;
      if (user.role === "admin") {
        // admin authorized
      } else if (user.role === "guide") {
        guideProfile = await GuideProfile.findOne({
          userId: user._id,
          verificationStatus: "approved",
        });

        if (!guideProfile) {
          res.status(403).json({
            success: false,
            message: "An approved guide profile is required to create experiences.",
          });
          return;
        }
        isGuide = true;
      } else {
        res.status(403).json({
          success: false,
          message: "Admin or approved guide permissions required.",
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

      let {
        title,
        slug,
        locationId,
        destinationId,
        shortDescription,
        description,
        category,
        images = [],
        price,
        currencyCode = "INR",
        durationMinutes = 180,
        maxParticipants = 10,
        minParticipants = 1,
        languages = ["english"],
        includedItems = [],
        meetingPoint = "",
        cancellationPolicy = "",
        isFeatured = false,
      } = body as Record<string, any>;

      // Infer descriptions if only one provided
      if (!shortDescription && description) {
        shortDescription = String(description).slice(0, 280);
      }
      if (!description && shortDescription) {
        description = String(shortDescription);
      }

      // Default category for guide forms
      if (!category || !CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
        category = "guided-tour";
      }

      // Format & auto-generate slug if omitted
      if (!slug || typeof slug !== "string" || !slug.trim()) {
        const baseSlug = String(title || "experience")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 50);
        slug = `${baseSlug || "exp"}-${Math.random().toString(36).slice(2, 7)}`;
      }

      // Auto-fallback location if not provided
      if (!locationId || !isValidId(locationId)) {
        const defaultLoc = await Location.findOne({ isActive: true });
        if (!defaultLoc) {
          res.status(400).json({
            success: false,
            message: "No active location available for new experiences.",
          });
          return;
        }
        locationId = defaultLoc._id.toString();
      }

      // Guides cannot set isFeatured; forced to false
      if (isGuide) {
        isFeatured = false;
      }

      price = Number(price);
      durationMinutes = Number(durationMinutes);
      maxParticipants = Number(maxParticipants);
      minParticipants = Number(minParticipants);

      if (
        !isNonEmptyString(title, 150) ||
        !isNonEmptyString(slug, 180) ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim().toLowerCase()) ||
        !isValidId(locationId) ||
        !isNonEmptyString(shortDescription, 300) ||
        !isNonEmptyString(description, 10000) ||
        typeof category !== "string" ||
        !CATEGORIES.includes(category as (typeof CATEGORIES)[number]) ||
        !isValidNumber(price, 0, 10000000) ||
        typeof currencyCode !== "string" ||
        !ALLOWED_CURRENCIES.test(currencyCode.trim().toUpperCase()) ||
        !isValidNumber(durationMinutes, 15, 10080) ||
        !Number.isInteger(durationMinutes) ||
        !isValidNumber(maxParticipants, 1, 10000) ||
        !Number.isInteger(maxParticipants) ||
        !isValidNumber(minParticipants, 1, maxParticipants) ||
        !Number.isInteger(minParticipants) ||
        (!isStringArray(images, 20, 2048) && !(Array.isArray(images) && images.length === 0)) ||
        !isStringArray(languages, 20, 40) ||
        (!isStringArray(includedItems, 30, 200) && !(Array.isArray(includedItems) && includedItems.length === 0)) ||
        typeof meetingPoint !== "string" ||
        meetingPoint.length > 500 ||
        typeof cancellationPolicy !== "string" ||
        cancellationPolicy.length > 2000 ||
        typeof isFeatured !== "boolean"
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid experience data. Check all required fields and limits.",
        });
        return;
      }

      const location = await Location.findOne({
        _id: locationId,
        isActive: true,
      });

      if (!location) {
        res.status(400).json({
          success: false,
          message: "An active location is required.",
        });
        return;
      }

      let validDestinationId: mongoose.Types.ObjectId | null = null;

      if (destinationId !== undefined && destinationId !== null && destinationId !== "") {
        if (!isValidId(destinationId)) {
          res.status(400).json({
            success: false,
            message: "Invalid destinationId.",
          });
          return;
        }

        const destination = await Destination.findOne({
          _id: destinationId,
          locationId: location._id,
          isActive: true,
        });

        if (!destination) {
          res.status(400).json({
            success: false,
            message: "Destination must be active and belong to the selected location.",
          });
          return;
        }

        validDestinationId = destination._id;
      }

      const experience = await Experience.create({
        title: title.trim(),
        slug: slug.trim().toLowerCase(),
        locationId: location._id,
        destinationId: validDestinationId,
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        category: category as any,
        images: images.map((image: string) => image.trim()),
        price,
        currencyCode: currencyCode.trim().toUpperCase(),
        durationMinutes,
        maxParticipants,
        minParticipants,
        languages: languages.map((language: string) => language.trim().toLowerCase()),
        includedItems: includedItems.map((item: string) => item.trim()),
        meetingPoint: meetingPoint.trim(),
        cancellationPolicy: cancellationPolicy.trim(),
        isFeatured,
        createdBy: user._id,
      });

      res.status(201).json({
        success: true,
        message: "Experience created successfully.",
        data: experience,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        res.status(409).json({
          success: false,
          message: "An experience with this slug already exists in this location.",
        });
        return;
      }

      console.error("Create experience error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to create experience.",
      });
    }
  },
);

// PATCH /api/experiences/:id
// Admin or experience owner guide: update editable fields.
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

      const id = getParam(req.params.id);

      if (!isValidId(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid experience ID.",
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
          message: "An active user account is required.",
        });
        return;
      }

      const current = await Experience.findById(id);

      if (!current) {
        res.status(404).json({
          success: false,
          message: "Experience not found.",
        });
        return;
      }

      // Check ownership & role
      if (user.role !== "admin") {
        if (user.role !== "guide") {
          res.status(403).json({
            success: false,
            message: "Guide access required.",
          });
          return;
        }

        const guideProfile = await GuideProfile.findOne({
          userId: user._id,
          verificationStatus: "approved",
        });

        if (!guideProfile) {
          res.status(403).json({
            success: false,
            message: "Approved guide profile required.",
          });
          return;
        }

        if (current.createdBy.toString() !== user._id.toString()) {
          res.status(403).json({
            success: false,
            message: "You can only edit experiences you own.",
          });
          return;
        }
      }

      const body: unknown = req.body;

      if (!isObject(body)) {
        res.status(400).json({
          success: false,
          message: "Request body must be a JSON object.",
        });
        return;
      }

      // Guides cannot modify isFeatured
      if (user.role !== "admin" && "isFeatured" in body) {
        res.status(403).json({
          success: false,
          message: "Only administrators can change the featured status.",
        });
        return;
      }

      const allowedFields = [
        "title",
        "slug",
        "locationId",
        "destinationId",
        "shortDescription",
        "description",
        "category",
        "images",
        "price",
        "currencyCode",
        "durationMinutes",
        "maxParticipants",
        "minParticipants",
        "languages",
        "includedItems",
        "meetingPoint",
        "cancellationPolicy",
        "isFeatured",
        "isActive",
      ];

      const updates = Object.keys(body);

      if (
        updates.length === 0 ||
        updates.some((key) => !allowedFields.includes(key))
      ) {
        res.status(400).json({
          success: false,
          message: "Request contains no editable fields or unknown fields.",
        });
        return;
      }

      const merged = {
        title: current.title,
        slug: current.slug,
        locationId: current.locationId.toString(),
        destinationId: current.destinationId?.toString() ?? null,
        shortDescription: current.shortDescription,
        description: current.description,
        category: current.category,
        images: current.images,
        price: current.price,
        currencyCode: current.currencyCode,
        durationMinutes: current.durationMinutes,
        maxParticipants: current.maxParticipants,
        minParticipants: current.minParticipants,
        languages: current.languages,
        includedItems: current.includedItems,
        meetingPoint: current.meetingPoint,
        cancellationPolicy: current.cancellationPolicy,
        isFeatured: current.isFeatured,
        isActive: current.isActive,
        ...body,
      };

      if (
        !isNonEmptyString(merged.title, 150) ||
        !isNonEmptyString(merged.slug, 180) ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(merged.slug).trim().toLowerCase()) ||
        !isValidId(merged.locationId) ||
        !isNonEmptyString(merged.shortDescription, 300) ||
        !isNonEmptyString(merged.description, 10000) ||
        typeof merged.category !== "string" ||
        !CATEGORIES.includes(merged.category as (typeof CATEGORIES)[number]) ||
        !isValidNumber(merged.price, 0, 10000000) ||
        typeof merged.currencyCode !== "string" ||
        !ALLOWED_CURRENCIES.test(merged.currencyCode.trim().toUpperCase()) ||
        !isValidNumber(merged.durationMinutes, 15, 10080) ||
        !Number.isInteger(merged.durationMinutes) ||
        !isValidNumber(merged.maxParticipants, 1, 10000) ||
        !Number.isInteger(merged.maxParticipants) ||
        !isValidNumber(merged.minParticipants, 1, merged.maxParticipants) ||
        !Number.isInteger(merged.minParticipants) ||
        !Array.isArray(merged.images) ||
        merged.images.length > 20 ||
        !merged.images.every((image: unknown) => isNonEmptyString(image, 2048)) ||
        !Array.isArray(merged.languages) ||
        merged.languages.length > 20 ||
        !merged.languages.every((language: unknown) => isNonEmptyString(language, 40)) ||
        !Array.isArray(merged.includedItems) ||
        merged.includedItems.length > 30 ||
        !merged.includedItems.every((item: unknown) => isNonEmptyString(item, 200)) ||
        typeof merged.meetingPoint !== "string" ||
        merged.meetingPoint.length > 500 ||
        typeof merged.cancellationPolicy !== "string" ||
        merged.cancellationPolicy.length > 2000 ||
        typeof merged.isFeatured !== "boolean" ||
        typeof merged.isActive !== "boolean"
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid experience data.",
        });
        return;
      }

      const location = await Location.findOne({
        _id: merged.locationId,
        isActive: true,
      });

      if (!location) {
        res.status(400).json({
          success: false,
          message: "An active location is required.",
        });
        return;
      }

      let validDestinationId: mongoose.Types.ObjectId | null = null;

      if (
        merged.destinationId !== null &&
        merged.destinationId !== undefined &&
        merged.destinationId !== ""
      ) {
        if (!isValidId(merged.destinationId)) {
          res.status(400).json({
            success: false,
            message: "Invalid destinationId.",
          });
          return;
        }

        const destination = await Destination.findOne({
          _id: merged.destinationId,
          locationId: location._id,
          isActive: true,
        });

        if (!destination) {
          res.status(400).json({
            success: false,
            message: "Destination must be active and belong to the selected location.",
          });
          return;
        }

        validDestinationId = destination._id;
      }

      const updated = await Experience.findByIdAndUpdate(
        id,
        {
          $set: {
            ...body,
            slug: String(merged.slug).trim().toLowerCase(),
            locationId: location._id,
            destinationId: validDestinationId,
            currencyCode: String(merged.currencyCode).trim().toUpperCase(),
          },
        },
        { new: true, runValidators: true }
      )
        .select("-createdBy")
        .populate("locationId", "name slug country countryCode state currencyCode")
        .populate("destinationId", "name slug");

      if (!updated) {
        res.status(404).json({
          success: false,
          message: "Experience not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Experience updated successfully.",
        data: updated,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        res.status(409).json({
          success: false,
          message: "An experience with this slug already exists in this location.",
        });
        return;
      }

      console.error("Update experience error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to update experience.",
      });
    }
  },
);

// DELETE /api/experiences/:id
// Admin or experience owner guide: deactivate an experience.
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

      const id = getParam(req.params.id);

      if (!isValidId(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid experience ID.",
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
          message: "An active user account is required.",
        });
        return;
      }

      const experience = await Experience.findById(id);

      if (!experience) {
        res.status(404).json({
          success: false,
          message: "Experience not found.",
        });
        return;
      }

      if (user.role !== "admin") {
        if (user.role !== "guide") {
          res.status(403).json({
            success: false,
            message: "Guide access required.",
          });
          return;
        }

        const guideProfile = await GuideProfile.findOne({
          userId: user._id,
          verificationStatus: "approved",
        });

        if (!guideProfile) {
          res.status(403).json({
            success: false,
            message: "Approved guide profile required.",
          });
          return;
        }

        if (experience.createdBy.toString() !== user._id.toString()) {
          res.status(403).json({
            success: false,
            message: "You can only delete experiences you own.",
          });
          return;
        }
      }

      experience.isActive = false;
      experience.isFeatured = false;
      await experience.save();

      res.status(200).json({
        success: true,
        message: "Experience deactivated successfully.",
        data: experience,
      });
    } catch (error) {
      console.error("Deactivate experience error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to deactivate experience.",
      });
    }
  },
);

export default router;

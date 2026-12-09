
import { Router } from "express";
import mongoose from "mongoose";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import multer from "multer";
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
  "lodge",
  "palace",
  "houseboat",
  "motel",
  "other",
] as const;

const getParam = (value: string | string[]): string =>
  Array.isArray(value) ? value[0] : value;

// Setup Multer Storage for secure media and document uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const isDocument =
      file.fieldname === "document" || file.mimetype === "application/pdf";
    const uploadPath = path.join(
      process.cwd(),
      "uploads",
      isDocument ? "documents" : "properties"
    );
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isDoc = file.fieldname === "document" || file.mimetype === "application/pdf";
    const prefix = isDoc ? "doc" : "media";
    const safeName = `${prefix}-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 52428800, // 50 MB max per file
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/webm",
      "video/quicktime",
      "application/pdf",
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Unsupported file type: ${file.mimetype}. Allowed types: JPG, PNG, WEBP, MP4, WEBM, MOV, PDF.`
        )
      );
    }
  },
});

// Binary file signature / magic numbers verification
function verifyFileSignature(
  filePath: string,
  reportedMime: string
): { valid: boolean; detectedMime?: string; error?: string } {
  try {
    const buffer = Buffer.alloc(16);
    const fd = fs.openSync(filePath, "r");
    const bytesRead = fs.readSync(fd, buffer, 0, 16, 0);
    fs.closeSync(fd);

    if (bytesRead < 4) {
      return { valid: false, error: "File corrupted or too small" };
    }

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { valid: true, detectedMime: "image/jpeg" };
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return { valid: true, detectedMime: "image/png" };
    }

    // WebP: RIFF (0..3) ... WEBP (8..11)
    if (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    ) {
      return { valid: true, detectedMime: "image/webp" };
    }

    // PDF: %PDF- (25 50 44 46 2D)
    if (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    ) {
      return { valid: true, detectedMime: "application/pdf" };
    }

    // MP4 / MOV: bytes 4..7 'ftyp'
    if (
      buffer[4] === 0x66 &&
      buffer[5] === 0x74 &&
      buffer[6] === 0x79 &&
      buffer[7] === 0x70
    ) {
      return {
        valid: true,
        detectedMime: reportedMime.includes("quicktime")
          ? "video/quicktime"
          : "video/mp4",
      };
    }

    // WebM: 1A 45 DF A3
    if (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    ) {
      return { valid: true, detectedMime: "video/webm" };
    }

    return {
      valid: false,
      error: "File binary signature does not match allowed image, video or PDF formats.",
    };
  } catch {
    return { valid: false, error: "Failed to verify binary file signature." };
  }
}

// GET /api/properties/geocode/reverse
// Reverse geocoding using OpenStreetMap Nominatim
router.get("/geocode/reverse", async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (
      isNaN(lat) ||
      isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({
        success: false,
        message: "Valid latitude (-90 to 90) and longitude (-180 to 180) are required",
      });
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`;
      const response = await fetch(nominatimUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Ghomoo-Travel/1.0 (contact@ghomoo.online)",
          "Accept-Language": "en",
        },
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Geocoding response status: ${response.status}`);
      }

      const data = (await response.json()) as {
        address?: Record<string, string>;
        display_name?: string;
      };
      const addr = data.address || {};

      const street = [
        addr.house_number,
        addr.road || addr.pedestrian || addr.footway || addr.path,
      ]
        .filter(Boolean)
        .join(", ");

      const locality =
        addr.suburb ||
        addr.neighbourhood ||
        addr.subdistrict ||
        addr.residential ||
        "";
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.county ||
        "";
      const state = addr.state || addr.region || "";
      const country = addr.country || "India";
      const postalCode = addr.postcode || "";

      res.status(200).json({
        success: true,
        address: {
          street: street || data.display_name?.split(",")[0] || "",
          locality,
          city,
          state,
          country,
          postalCode,
          formatted: data.display_name || "",
          latitude: lat,
          longitude: lng,
        },
      });
    } catch {
      clearTimeout(timeoutId);
      // Graceful fallback: return the coordinates
      res.status(200).json({
        success: true,
        address: {
          street: "",
          locality: "",
          city: "",
          state: "",
          country: "India",
          postalCode: "",
          latitude: lat,
          longitude: lng,
        },
        message: "Coordinates captured. Please enter your address details manually.",
      });
    }
  } catch (error) {
    console.error("Reverse geocoding error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to reverse geocode coordinates",
    });
  }
});

// POST /api/properties/upload-media
// Authenticated upload for photos, videos (max 50 MB), and documents (max 15 MB)
router.post(
  "/upload-media",
  requireAuth,
  requireActiveUser,
  (req, res) => {
    upload.single("file")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          res.status(400).json({
            success: false,
            message: "File exceeds the 50 MB maximum size limit.",
          });
          return;
        }
        res.status(400).json({
          success: false,
          message: `Upload error: ${err.message}`,
        });
        return;
      } else if (err) {
        res.status(400).json({
          success: false,
          message: err.message || "Failed to process uploaded file",
        });
        return;
      }

      if (!req.file) {
        res.status(400).json({
          success: false,
          message: "No file was uploaded.",
        });
        return;
      }

      // Verify actual binary file signature (magic numbers)
      const sig = verifyFileSignature(req.file.path, req.file.mimetype);
      if (!sig.valid) {
        try {
          fs.unlinkSync(req.file.path);
        } catch {}
        res.status(400).json({
          success: false,
          message: sig.error || "File signature does not match allowed media or document formats",
        });
        return;
      }

      const isDoc =
        sig.detectedMime === "application/pdf" ||
        req.file.fieldname === "document" ||
        req.file.mimetype === "application/pdf";

      // File size limits by type
      // Documents: max 15 MB
      if (isDoc && req.file.size > 15728640) {
        try {
          fs.unlinkSync(req.file.path);
        } catch {}
        res.status(400).json({
          success: false,
          message: "Document exceeds the 15 MB maximum size limit.",
        });
        return;
      }

      // Images: max 10 MB
      const isImg = ["image/jpeg", "image/png", "image/webp"].includes(
        sig.detectedMime || ""
      );
      if (isImg && req.file.size > 10485760) {
        try {
          fs.unlinkSync(req.file.path);
        } catch {}
        res.status(400).json({
          success: false,
          message: "Image exceeds the 10 MB maximum size limit.",
        });
        return;
      }

      // Sensitive KYC documents use the authenticated /api/properties/documents route
      const fileUrl = isDoc
        ? `/api/properties/documents/${req.file.filename}`
        : `/uploads/properties/${req.file.filename}`;

      res.status(200).json({
        success: true,
        url: fileUrl,
        fileName: path.basename(req.file.originalname),
        sizeBytes: req.file.size,
        mimeType: sig.detectedMime || req.file.mimetype,
      });
    });
  }
);

// GET /api/properties/documents/:filename
// Authenticated and authorized access to sensitive KYC / legal property documents
router.get(
  "/documents/:filename",
  requireAuth,
  requireActiveUser,
  async (req: AuthenticatedRequest, res) => {
    try {
      const rawFilename = req.params.filename;
      const filename = path.basename(Array.isArray(rawFilename) ? rawFilename[0] : rawFilename);

      if (
        !filename ||
        !/^[a-zA-Z0-9_\-\.]+$/.test(filename) ||
        filename.includes("..") ||
        filename.startsWith(".")
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid document filename",
        });
        return;
      }

      const user = await User.findOne({
        firebaseUid: req.uid,
        isActive: true,
        accountStatus: "active",
      }).select("_id role");

      if (!user) {
        res.status(403).json({
          success: false,
          message: "Active account required to view documents",
        });
        return;
      }

      let isAuthorized = user.role === "admin";

      if (!isAuthorized) {
        // Escape regex metacharacters to prevent ReDoS or wildcard bypass
        const safeRegex = filename.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const property = await Property.findOne({
          ownerId: user._id,
          $or: [
            { "legal.documents.url": { $regex: `${safeRegex}$` } },
            { "legal.documents.name": filename },
            { "legal.ownershipProofUrl": { $regex: `${safeRegex}$` } },
            { "legal.panProofUrl": { $regex: `${safeRegex}$` } },
          ],
        }).select("_id");

        if (property) {
          isAuthorized = true;
        }
      }

      if (!isAuthorized) {
        res.status(403).json({
          success: false,
          message: "You are not authorized to view this document",
        });
        return;
      }

      const filePath = path.join(process.cwd(), "uploads", "documents", filename);

      if (!fs.existsSync(filePath)) {
        res.status(404).json({
          success: false,
          message: "Document not found",
        });
        return;
      }

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", "default-src 'none'");
      res.setHeader("Cache-Control", "private, no-cache, no-store, must-revalidate");

      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(res);
    } catch (error) {
      console.error("Document download error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to retrieve document",
      });
    }
  }
);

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
        .select("-ownerId -verificationNote -legalOwnerName -propertyManagerName -contactEmail -finance -legal")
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

// GET /api/properties/owner/property/:id
// Owner-only: fetch single property with full sensitive details to edit/resume
router.get(
  "/owner/property/:id",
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

      const property = await Property.findOne({
        _id: id,
        ownerId: user._id,
      })
        .select("+legalOwnerName +propertyManagerName +contactEmail +finance +legal")
        .lean();

      if (!property) {
        res.status(404).json({
          success: false,
          message: "Property not found or you do not own this property",
        });
        return;
      }

      res.status(200).json({
        success: true,
        property,
      });
    } catch (error) {
      console.error("Fetch owner property detail error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to fetch property",
      });
    }
  }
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
      .select("-ownerId -verificationNote -legalOwnerName -propertyManagerName -contactEmail -finance -legal")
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

      // Validate required Legal Owner Name
      if (
        typeof body.legalOwnerName !== "string" ||
        body.legalOwnerName.trim().length < 2
      ) {
        res.status(400).json({
          success: false,
          message:
            "Property Owner / Legal Owner Name is required (at least 2 characters).",
        });
        return;
      }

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

      // Validate Rooms if provided
      let computedPrice = typeof body.pricePerDay === "number" ? body.pricePerDay : 0;
      let computedGuests = typeof body.maxGuests === "number" ? body.maxGuests : 0;
      const sanitizedRooms: Array<Record<string, unknown>> = [];

      if (Array.isArray(body.rooms) && body.rooms.length > 0) {
        for (const [idx, room] of body.rooms.entries()) {
          if (!room || typeof room.name !== "string" || !room.name.trim()) {
            res.status(400).json({
              success: false,
              message: `Room #${idx + 1} must have a valid name`,
            });
            return;
          }
          const price = Number(room.pricePerNight);
          if (!Number.isFinite(price) || price < 0 || price > 1000000) {
            res.status(400).json({
              success: false,
              message: `Room "${room.name}" must have a valid price per night between 0 and 1,000,000`,
            });
            return;
          }
          const totalRooms = Number(room.totalRooms ?? 1);
          if (!Number.isInteger(totalRooms) || totalRooms < 1 || totalRooms > 1000) {
            res.status(400).json({
              success: false,
              message: `Room "${room.name}" total rooms must be an integer between 1 and 1,000`,
            });
            return;
          }
          const guests = Number(room.maxGuests ?? 2);
          if (!Number.isInteger(guests) || guests < 1 || guests > 50) {
            res.status(400).json({
              success: false,
              message: `Room "${room.name}" max guests must be between 1 and 50`,
            });
            return;
          }

          sanitizedRooms.push({
            name: room.name.trim(),
            pricePerNight: price,
            totalRooms,
            availableRooms: Number(room.availableRooms ?? totalRooms),
            maxGuests: guests,
            bedDetails: Array.isArray(room.bedDetails) ? room.bedDetails : [{ bedType: "double", count: 1 }],
            roomSize: room.roomSize && typeof room.roomSize === "object" ? {
              value: Number(room.roomSize.value || 0),
              unit: room.roomSize.unit === "sqm" ? "sqm" : "sqft",
            } : { value: 0, unit: "sqft" },
            description: typeof room.description === "string" ? room.description.trim() : "",
            amenities: Array.isArray(room.amenities) ? room.amenities.map(String) : [],
            images: Array.isArray(room.images) ? room.images.map(String) : [],
            videos: Array.isArray(room.videos)
              ? (room.videos as any[])
                  .filter((v) => v && typeof v.url === "string" && v.url.trim())
                  .map((v) => ({
                    url: v.url.trim(),
                    title: typeof v.title === "string" ? v.title.trim() : "",
                    sizeBytes: typeof v.sizeBytes === "number" ? Math.min(v.sizeBytes, 52428800) : 0,
                    mimeType: ["video/mp4", "video/webm", "video/quicktime"].includes(v.mimeType) ? v.mimeType : "video/mp4",
                  }))
              : [],
          });
        }

        if (computedPrice <= 0) {
          computedPrice = Math.min(...sanitizedRooms.map((r) => r.pricePerNight as number));
        }
        if (computedGuests <= 0) {
          computedGuests = Math.max(...sanitizedRooms.map((r) => r.maxGuests as number));
        }
      }

      if (
        !Number.isFinite(computedPrice) ||
        computedPrice < 0 ||
        computedPrice > 1000000
      ) {
        res.status(400).json({
          success: false,
          message: "pricePerDay must be a number between 0 and 1000000",
        });
        return;
      }

      if (
        !Number.isInteger(computedGuests) ||
        computedGuests < 1 ||
        computedGuests > 100
      ) {
        res.status(400).json({
          success: false,
          message: "maxGuests must be an integer between 1 and 100",
        });
        return;
      }

      // Validate Videos - strictly <= 2 videos, strictly <= 50 MB each
      const sanitizedVideos: Array<Record<string, unknown>> = [];
      if (body.videos !== undefined) {
        if (!Array.isArray(body.videos)) {
          res.status(400).json({
            success: false,
            message: "videos must be an array",
          });
          return;
        }

        if (body.videos.length > 2) {
          res.status(400).json({
            success: false,
            message: "You can upload a maximum of 2 property videos per listing.",
          });
          return;
        }

        for (const [idx, v] of body.videos.entries()) {
          if (!v || typeof v.url !== "string" || !v.url.trim()) {
            res.status(400).json({
              success: false,
              message: `Video #${idx + 1} must have a valid URL`,
            });
            return;
          }
          const sizeBytes = Number(v.sizeBytes ?? 0);
          if (sizeBytes > 52428800) {
            res.status(400).json({
              success: false,
              message: `Video #${idx + 1} exceeds the strict 50 MB size limit (${(sizeBytes / (1024 * 1024)).toFixed(1)} MB).`,
            });
            return;
          }
          const mime = typeof v.mimeType === "string" ? v.mimeType : "video/mp4";
          if (!["video/mp4", "video/webm", "video/quicktime"].includes(mime)) {
            res.status(400).json({
              success: false,
              message: `Video #${idx + 1} has unsupported format: ${mime}. Allowed: MP4, WebM, QuickTime.`,
            });
            return;
          }
          sanitizedVideos.push({
            url: v.url.trim(),
            title: typeof v.title === "string" ? v.title.trim() : "",
            sizeBytes,
            mimeType: mime,
          });
        }
      }

      // Validate Finance details if provided
      const financeInput = body.finance && typeof body.finance === "object" ? body.finance : null;
      if (financeInput) {
        if (financeInput.ifscCode && typeof financeInput.ifscCode === "string") {
          const ifscClean = financeInput.ifscCode.trim().toUpperCase();
          if (ifscClean && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscClean)) {
            res.status(400).json({
              success: false,
              message: "Invalid IFSC Code format. Example: HDFC0001234",
            });
            return;
          }
        }
        if (financeInput.accountNumber && typeof financeInput.accountNumber === "string") {
          const accClean = financeInput.accountNumber.trim();
          if (accClean && !/^\d{8,25}$/.test(accClean)) {
            res.status(400).json({
              success: false,
              message: "Bank Account Number must be between 8 and 25 digits",
            });
            return;
          }
        }
      }

      // Validate Legal details if provided
      const legalInput = body.legal && typeof body.legal === "object" ? body.legal : null;
      if (legalInput) {
        if (legalInput.panNumber && typeof legalInput.panNumber === "string") {
          const panClean = legalInput.panNumber.trim().toUpperCase();
          if (panClean && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panClean)) {
            res.status(400).json({
              success: false,
              message: "Invalid PAN number format. Example: ABCDE1234F",
            });
            return;
          }
        }
        if (legalInput.gstRegistered && legalInput.gstin && typeof legalInput.gstin === "string") {
          const gstClean = legalInput.gstin.trim().toUpperCase();
          if (gstClean && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstClean)) {
            res.status(400).json({
              success: false,
              message: "Invalid GSTIN format. Example: 07AAAAA0000A1Z5",
            });
            return;
          }
        }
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
        images.length > 60 ||
        !images.every(
          (item: unknown) =>
            typeof item === "string" &&
            item.trim().length > 0 &&
            item.trim().length <= 2048,
        )
      ) {
        res.status(400).json({
          success: false,
          message: "images must contain at most 60 valid strings",
        });
        return;
      }

      const property = await Property.create({
        ownerId: user._id,
        name: body.name.trim(),
        propertyCategory:
          body.propertyCategory === "homestays_villas"
            ? "homestays_villas"
            : "hotel",
        propertySubtype:
          typeof body.propertySubtype === "string" && body.propertySubtype.trim()
            ? body.propertySubtype.trim()
            : body.propertyType,
        propertyType: body.propertyType,
        legalOwnerName: body.legalOwnerName.trim(),
        propertyManagerName:
          typeof body.propertyManagerName === "string"
            ? body.propertyManagerName.trim()
            : "",
        contactEmail:
          typeof body.contactEmail === "string"
            ? body.contactEmail.trim().toLowerCase()
            : "",
        description: body.description.trim(),
        address: body.address.trim(),
        locality:
          typeof body.locality === "string" ? body.locality.trim() : "",
        city: body.city.trim(),
        state: body.state.trim(),
        country:
          typeof body.country === "string" && body.country.trim()
            ? body.country.trim()
            : "India",
        postalCode:
          typeof body.postalCode === "string" ? body.postalCode.trim() : "",
        location: {
          latitude:
            body.location?.latitude !== undefined
              ? Number(body.location.latitude)
              : null,
          longitude:
            body.location?.longitude !== undefined
              ? Number(body.location.longitude)
              : null,
          address: body.address.trim(),
          locality:
            typeof body.locality === "string" ? body.locality.trim() : "",
          city: body.city.trim(),
          state: body.state.trim(),
          country:
            typeof body.country === "string" && body.country.trim()
              ? body.country.trim()
              : "India",
          postalCode:
            typeof body.postalCode === "string" ? body.postalCode.trim() : "",
        },
        pricePerDay: computedPrice,
        maxGuests: computedGuests,
        rooms: sanitizedRooms,
        amenities: amenities.map((item: string) => item.trim()),
        images: images.map((item: string) => item.trim()),
        categorizedPhotos:
          body.categorizedPhotos && typeof body.categorizedPhotos === "object"
            ? body.categorizedPhotos
            : undefined,
        videos: sanitizedVideos,
        contactPhone:
          typeof body.contactPhone === "string" ? body.contactPhone.trim() : "",
        checkInTime:
          typeof body.checkInTime === "string" ? body.checkInTime : "14:00",
        checkOutTime:
          typeof body.checkOutTime === "string" ? body.checkOutTime : "11:00",
        policies:
          body.policies && typeof body.policies === "object"
            ? {
                checkInTime:
                  body.policies.checkInTime || body.checkInTime || "14:00",
                checkOutTime:
                  body.policies.checkOutTime || body.checkOutTime || "11:00",
                cancellationPolicy: [
                  "flexible",
                  "moderate",
                  "strict",
                ].includes(body.policies.cancellationPolicy)
                  ? body.policies.cancellationPolicy
                  : "flexible",
                cancellationDetails:
                  typeof body.policies.cancellationDetails === "string"
                    ? body.policies.cancellationDetails
                    : "Full refund if cancelled up to 24 hours prior to check-in.",
                houseRules:
                  body.policies.houseRules &&
                  typeof body.policies.houseRules === "object"
                    ? {
                        petsAllowed: Boolean(
                          body.policies.houseRules.petsAllowed
                        ),
                        smokingAllowed: Boolean(
                          body.policies.houseRules.smokingAllowed
                        ),
                        partiesAllowed: Boolean(
                          body.policies.houseRules.partiesAllowed
                        ),
                        alcoholPolicy:
                          typeof body.policies.houseRules.alcoholPolicy ===
                          "string"
                            ? body.policies.houseRules.alcoholPolicy
                            : "not_allowed",
                        additionalRules: Array.isArray(
                          body.policies.houseRules.additionalRules
                        )
                          ? body.policies.houseRules.additionalRules.map(String)
                          : [],
                      }
                    : undefined,
                childAndExtraBedPolicy:
                  body.policies.childAndExtraBedPolicy &&
                  typeof body.policies.childAndExtraBedPolicy === "object"
                    ? {
                        childrenAllowed: Boolean(
                          body.policies.childAndExtraBedPolicy.childrenAllowed
                        ),
                        childPolicyDetails:
                          typeof body.policies.childAndExtraBedPolicy
                            .childPolicyDetails === "string"
                            ? body.policies.childAndExtraBedPolicy
                                .childPolicyDetails
                            : "",
                        extraBedAvailable: Boolean(
                          body.policies.childAndExtraBedPolicy.extraBedAvailable
                        ),
                        extraBedPrice: Number(
                          body.policies.childAndExtraBedPolicy.extraBedPrice || 0
                        ),
                        maxExtraBeds: Number(
                          body.policies.childAndExtraBedPolicy.maxExtraBeds || 0
                        ),
                      }
                    : undefined,
              }
            : undefined,
        finance: financeInput
          ? {
              accountHolderName:
                typeof financeInput.accountHolderName === "string"
                  ? financeInput.accountHolderName.trim()
                  : "",
              accountNumber:
                typeof financeInput.accountNumber === "string"
                  ? financeInput.accountNumber.trim()
                  : "",
              bankName:
                typeof financeInput.bankName === "string"
                  ? financeInput.bankName.trim()
                  : "",
              ifscCode:
                typeof financeInput.ifscCode === "string"
                  ? financeInput.ifscCode.trim().toUpperCase()
                  : "",
              verificationStatus: "submitted",
            }
          : undefined,
        legal: legalInput
          ? {
              panNumber:
                typeof legalInput.panNumber === "string"
                  ? legalInput.panNumber.trim().toUpperCase()
                  : "",
              gstRegistered: Boolean(legalInput.gstRegistered),
              gstin:
                typeof legalInput.gstin === "string"
                  ? legalInput.gstin.trim().toUpperCase()
                  : "",
              documents: Array.isArray(legalInput.documents)
                ? legalInput.documents
                : [],
            }
          : undefined,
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

// PATCH /api/properties/admin/:id
// Admin-only: edit property details prior to approval/publishing.
router.patch(
  "/admin/:id",
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res) => {
    try {
      const id = getParam(req.params.id);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid property ID",
        });
        return;
      }

      const existingProperty = await Property.findById(id);
      if (!existingProperty) {
        res.status(404).json({
          success: false,
          message: "Property not found",
        });
        return;
      }

      const adminUser = await User.findOne({ firebaseUid: req.uid }).select("_id");

      const body = req.body ?? {};
      const updates: Record<string, unknown> = {};

      const allowedSimpleFields = [
        "name",
        "legalOwnerName",
        "propertyManagerName",
        "contactEmail",
        "contactPhone",
        "description",
        "address",
        "city",
        "state",
        "country",
        "postalCode",
      ] as const;

      for (const field of allowedSimpleFields) {
        if (field in body) {
          const val = body[field];
          if (typeof val === "string") {
            updates[field] = val.trim();
          }
        }
      }

      if ("name" in updates) {
        const nameVal = updates.name as string;
        if (nameVal.length < 2 || nameVal.length > 150) {
          res.status(400).json({
            success: false,
            message: "Property name must be between 2 and 150 characters",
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

      if ("propertyCategory" in body) {
        updates.propertyCategory = body.propertyCategory === "homestays_villas" ? "homestays_villas" : "hotel";
      }

      if ("propertySubtype" in body && typeof body.propertySubtype === "string") {
        updates.propertySubtype = body.propertySubtype.trim();
      }

      if ("propertyType" in body) {
        if (
          typeof body.propertyType !== "string" ||
          !propertyTypes.includes(body.propertyType as (typeof propertyTypes)[number])
        ) {
          res.status(400).json({
            success: false,
            message: "Invalid propertyType",
          });
          return;
        }
        updates.propertyType = body.propertyType;
      }

      if ("rooms" in body && Array.isArray(body.rooms)) {
        const sanitizedRooms: Array<Record<string, unknown>> = [];
        for (const [idx, room] of body.rooms.entries()) {
          if (!room || typeof room.name !== "string" || !room.name.trim()) {
            res.status(400).json({
              success: false,
              message: `Room #${idx + 1} must have a valid name`,
            });
            return;
          }
          const price = Number(room.pricePerNight);
          if (!Number.isFinite(price) || price < 0 || price > 1000000) {
            res.status(400).json({
              success: false,
              message: `Room "${room.name}" must have a valid price per night between 0 and 1,000,000`,
            });
            return;
          }
          sanitizedRooms.push({
            name: room.name.trim(),
            pricePerNight: price,
            totalRooms: Number(room.totalRooms ?? 1),
            availableRooms: Number(room.availableRooms ?? room.totalRooms ?? 1),
            maxGuests: Number(room.maxGuests ?? 2),
            bedDetails: Array.isArray(room.bedDetails) ? room.bedDetails : [{ bedType: "double", count: 1 }],
            roomSize: room.roomSize && typeof room.roomSize === "object" ? {
              value: Number(room.roomSize.value || 0),
              unit: room.roomSize.unit === "sqm" ? "sqm" : "sqft",
            } : { value: 0, unit: "sqft" },
            description: typeof room.description === "string" ? room.description.trim() : "",
            amenities: Array.isArray(room.amenities) ? room.amenities.map(String) : [],
            images: Array.isArray(room.images) ? room.images.map(String) : [],
            videos: Array.isArray(room.videos)
              ? (room.videos as any[])
                  .filter((v) => v && typeof v.url === "string" && v.url.trim())
                  .map((v) => ({
                    url: v.url.trim(),
                    title: typeof v.title === "string" ? v.title.trim() : "",
                    sizeBytes: typeof v.sizeBytes === "number" ? Math.min(v.sizeBytes, 52428800) : 0,
                    mimeType: ["video/mp4", "video/webm", "video/quicktime"].includes(v.mimeType) ? v.mimeType : "video/mp4",
                  }))
              : [],
          });
        }
        updates.rooms = sanitizedRooms;
      }

      if ("videos" in body) {
        if (!Array.isArray(body.videos)) {
          res.status(400).json({
            success: false,
            message: "videos must be an array",
          });
          return;
        }
        if (body.videos.length > 2) {
          res.status(400).json({
            success: false,
            message: "You can upload a maximum of 2 property videos per listing.",
          });
          return;
        }
        const sanitizedVideos = [];
        for (const [idx, v] of body.videos.entries()) {
          if (!v || typeof v.url !== "string" || !v.url.trim()) {
            res.status(400).json({
              success: false,
              message: `Video #${idx + 1} must have a valid URL`,
            });
            return;
          }
          const sizeBytes = Number(v.sizeBytes ?? 0);
          if (sizeBytes > 52428800) {
            res.status(400).json({
              success: false,
              message: `Video #${idx + 1} exceeds 50 MB limit`,
            });
            return;
          }
          sanitizedVideos.push({
            url: v.url.trim(),
            title: typeof v.title === "string" ? v.title.trim() : "",
            sizeBytes,
            mimeType: typeof v.mimeType === "string" ? v.mimeType : "video/mp4",
          });
        }
        updates.videos = sanitizedVideos;
      }

      if ("amenities" in body && Array.isArray(body.amenities)) {
        updates.amenities = body.amenities.map(String);
      }

      if ("images" in body && Array.isArray(body.images)) {
        updates.images = body.images.map(String);
      }

      if ("categorizedPhotos" in body && typeof body.categorizedPhotos === "object") {
        updates.categorizedPhotos = body.categorizedPhotos;
      }

      if ("location" in body && typeof body.location === "object") {
        updates.location = body.location;
      }

      if ("policies" in body && typeof body.policies === "object") {
        updates.policies = body.policies;
      }

      if ("pricePerDay" in body) {
        const ppd = Number(body.pricePerDay);
        if (Number.isFinite(ppd) && ppd >= 0) {
          updates.pricePerDay = ppd;
        }
      }

      if ("maxGuests" in body) {
        const mg = Number(body.maxGuests);
        if (Number.isFinite(mg) && mg >= 1) {
          updates.maxGuests = mg;
        }
      }

      // Security: never accidentally overwrite or transfer ownership
      delete updates.ownerId;
      delete updates._id;

      // Audit tracking
      updates.adminEditedBy = adminUser?._id || null;
      updates.adminEditedAt = new Date();

      const updatedProperty = await Property.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      );

      res.status(200).json({
        success: true,
        message: "Property details updated successfully by admin",
        property: updatedProperty,
      });
    } catch (error) {
      console.error("Admin edit property error:", error);
      res.status(500).json({
        success: false,
        message: "Unable to update property details",
      });
    }
  }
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
        "propertyCategory",
        "propertySubtype",
        "propertyType",
        "legalOwnerName",
        "propertyManagerName",
        "contactEmail",
        "description",
        "address",
        "locality",
        "city",
        "state",
        "country",
        "postalCode",
        "location",
        "pricePerDay",
        "maxGuests",
        "rooms",
        "amenities",
        "images",
        "categorizedPhotos",
        "videos",
        "contactPhone",
        "checkInTime",
        "checkOutTime",
        "policies",
        "finance",
        "legal",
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
        "legalOwnerName",
        "propertyManagerName",
        "contactEmail",
        "description",
        "address",
        "locality",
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

      if ("legalOwnerName" in updates) {
        const ownerName = updates.legalOwnerName as string;
        if (ownerName.length < 2 || ownerName.length > 150) {
          res.status(400).json({
            success: false,
            message: "Property Owner / Legal Owner Name must be between 2 and 150 characters",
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

      if ("propertyCategory" in body) {
        updates.propertyCategory = body.propertyCategory === "homestays_villas" ? "homestays_villas" : "hotel";
      }

      if ("propertySubtype" in body && typeof body.propertySubtype === "string") {
        updates.propertySubtype = body.propertySubtype.trim();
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

      if ("rooms" in body && Array.isArray(body.rooms)) {
        const sanitizedRooms: Array<Record<string, unknown>> = [];
        for (const [idx, room] of body.rooms.entries()) {
          if (!room || typeof room.name !== "string" || !room.name.trim()) {
            res.status(400).json({
              success: false,
              message: `Room #${idx + 1} must have a valid name`,
            });
            return;
          }
          const price = Number(room.pricePerNight);
          if (!Number.isFinite(price) || price < 0 || price > 1000000) {
            res.status(400).json({
              success: false,
              message: `Room "${room.name}" must have a valid price per night between 0 and 1,000,000`,
            });
            return;
          }
          sanitizedRooms.push({
            name: room.name.trim(),
            pricePerNight: price,
            totalRooms: Number(room.totalRooms ?? 1),
            availableRooms: Number(room.availableRooms ?? room.totalRooms ?? 1),
            maxGuests: Number(room.maxGuests ?? 2),
            bedDetails: Array.isArray(room.bedDetails) ? room.bedDetails : [{ bedType: "double", count: 1 }],
            roomSize: room.roomSize && typeof room.roomSize === "object" ? {
              value: Number(room.roomSize.value || 0),
              unit: room.roomSize.unit === "sqm" ? "sqm" : "sqft",
            } : { value: 0, unit: "sqft" },
            description: typeof room.description === "string" ? room.description.trim() : "",
            amenities: Array.isArray(room.amenities) ? room.amenities.map(String) : [],
            images: Array.isArray(room.images) ? room.images.map(String) : [],
            videos: Array.isArray(room.videos)
              ? (room.videos as any[])
                  .filter((v) => v && typeof v.url === "string" && v.url.trim())
                  .map((v) => ({
                    url: v.url.trim(),
                    title: typeof v.title === "string" ? v.title.trim() : "",
                    sizeBytes: typeof v.sizeBytes === "number" ? Math.min(v.sizeBytes, 52428800) : 0,
                    mimeType: ["video/mp4", "video/webm", "video/quicktime"].includes(v.mimeType) ? v.mimeType : "video/mp4",
                  }))
              : [],
          });
        }
        updates.rooms = sanitizedRooms;
      }

      if ("videos" in body) {
        if (!Array.isArray(body.videos)) {
          res.status(400).json({
            success: false,
            message: "videos must be an array",
          });
          return;
        }
        if (body.videos.length > 2) {
          res.status(400).json({
            success: false,
            message: "You can upload a maximum of 2 property videos per listing.",
          });
          return;
        }
        const sanitizedVideos = [];
        for (const [idx, v] of body.videos.entries()) {
          if (!v || typeof v.url !== "string" || !v.url.trim()) {
            res.status(400).json({
              success: false,
              message: `Video #${idx + 1} must have a valid URL`,
            });
            return;
          }
          const sizeBytes = Number(v.sizeBytes ?? 0);
          if (sizeBytes > 52428800) {
            res.status(400).json({
              success: false,
              message: `Video #${idx + 1} exceeds 50 MB limit`,
            });
            return;
          }
          sanitizedVideos.push({
            url: v.url.trim(),
            title: typeof v.title === "string" ? v.title.trim() : "",
            sizeBytes,
            mimeType: typeof v.mimeType === "string" ? v.mimeType : "video/mp4",
          });
        }
        updates.videos = sanitizedVideos;
      }

      if ("categorizedPhotos" in body && typeof body.categorizedPhotos === "object") {
        updates.categorizedPhotos = body.categorizedPhotos;
      }

      if ("location" in body && typeof body.location === "object") {
        updates.location = body.location;
      }

      if ("policies" in body && typeof body.policies === "object") {
        updates.policies = body.policies;
      }

      if ("finance" in body && typeof body.finance === "object") {
        const fin = body.finance;
        if (fin.ifscCode && typeof fin.ifscCode === "string") {
          const ifscClean = fin.ifscCode.trim().toUpperCase();
          if (ifscClean && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscClean)) {
            res.status(400).json({
              success: false,
              message: "Invalid IFSC Code format",
            });
            return;
          }
        }
        updates.finance = {
          accountHolderName: typeof fin.accountHolderName === "string" ? fin.accountHolderName.trim() : "",
          accountNumber: typeof fin.accountNumber === "string" ? fin.accountNumber.trim() : "",
          bankName: typeof fin.bankName === "string" ? fin.bankName.trim() : "",
          ifscCode: typeof fin.ifscCode === "string" ? fin.ifscCode.trim().toUpperCase() : "",
          verificationStatus: "submitted",
        };
      }

      if ("legal" in body && typeof body.legal === "object") {
        const leg = body.legal;
        if (leg.panNumber && typeof leg.panNumber === "string") {
          const panClean = leg.panNumber.trim().toUpperCase();
          if (panClean && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panClean)) {
            res.status(400).json({
              success: false,
              message: "Invalid PAN number format",
            });
            return;
          }
        }
        updates.legal = {
          panNumber: typeof leg.panNumber === "string" ? leg.panNumber.trim().toUpperCase() : "",
          gstRegistered: Boolean(leg.gstRegistered),
          gstin: typeof leg.gstin === "string" ? leg.gstin.trim().toUpperCase() : "",
          documents: Array.isArray(leg.documents) ? leg.documents : [],
        };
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
          body.images.length > 60 ||
          !body.images.every(
            (item: unknown) =>
              typeof item === "string" &&
              item.trim().length > 0 &&
              item.trim().length <= 2048,
          )
        ) {
          res.status(400).json({
            success: false,
            message: "images must contain at most 60 valid strings",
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


import mongoose, { Schema, type InferSchemaType } from "mongoose";

const bedDetailSchema = new Schema(
  {
    bedType: {
      type: String,
      enum: ["single", "twin", "double", "queen", "king", "bunk", "sofa_bed", "other"],
      default: "double",
    },
    count: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
      default: 1,
    },
  },
  { _id: false }
);

const videoSchema = new Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },
    sizeBytes: {
      type: Number,
      min: 0,
      max: 52428800, // Strict 50 MB per video limit
      default: 0,
    },
    mimeType: {
      type: String,
      enum: ["video/mp4", "video/webm", "video/quicktime"],
      default: "video/mp4",
    },
  },
  { _id: true }
);

const roomSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    pricePerNight: {
      type: Number,
      required: true,
      min: 0,
      max: 1000000,
    },
    totalRooms: {
      type: Number,
      required: true,
      min: 1,
      max: 1000,
      default: 1,
    },
    availableRooms: {
      type: Number,
      required: true,
      min: 0,
      max: 1000,
      default: 1,
    },
    maxGuests: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
      default: 2,
    },
    bedDetails: {
      type: [bedDetailSchema],
      default: [{ bedType: "double", count: 1 }],
    },
    roomSize: {
      value: {
        type: Number,
        min: 0,
        max: 50000,
        default: 0,
      },
      unit: {
        type: String,
        enum: ["sqft", "sqm"],
        default: "sqft",
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    videos: {
      type: [videoSchema],
      default: [],
    },
  },
  { _id: true }
);

const legalDocumentSchema = new Schema(
  {
    documentType: {
      type: String,
      enum: ["ownership_proof", "identity_proof", "registration_cert", "other"],
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const propertySchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
    },

    propertyCategory: {
      type: String,
      enum: ["hotel", "homestays_villas", "other"],
      default: "hotel",
      index: true,
    },

    propertySubtype: {
      type: String,
      trim: true,
      default: "hotel",
      index: true,
    },

    propertyType: {
      type: String,
      enum: [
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
      ],
      required: true,
      index: true,
    },

    // Legal / Owner identity (RESTRICTED - select: false on public endpoints)
    legalOwnerName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
      select: false,
    },

    propertyManagerName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
      select: false,
    },

    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: "",
      select: false,
    },

    contactPhone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    locality: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    country: {
      type: String,
      required: true,
      trim: true,
      default: "India",
    },

    postalCode: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },

    location: {
      latitude: {
        type: Number,
        min: -90,
        max: 90,
        default: null,
      },
      longitude: {
        type: Number,
        min: -180,
        max: 180,
        default: null,
      },
      address: { type: String, default: "" },
      locality: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      country: { type: String, default: "India" },
      postalCode: { type: String, default: "" },
    },

    // Standard rate and guest capacity (auto-aligned with rooms for backward compatibility)
    pricePerDay: {
      type: Number,
      required: true,
      min: 0,
      max: 1000000,
    },

    maxGuests: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: "Maximum guests must be a whole number.",
      },
    },

    // Multi-room support
    rooms: {
      type: [roomSchema],
      default: [],
    },

    amenities: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 100,
        },
      ],
      default: [],
      validate: {
        validator: (items: string[]) =>
          items.length <= 100 && items.every((item) => item.length > 0),
        message: "A property can have up to 100 valid amenities.",
      },
    },

    // General property images
    images: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 2048,
        },
      ],
      default: [],
      validate: {
        validator: (items: string[]) =>
          items.length <= 60 && items.every((item) => item.length > 0),
        message: "A property can have up to 60 valid image URLs.",
      },
    },

    // Categorized Property & Room Photos
    categorizedPhotos: {
      exterior: { type: [String], default: [] },
      lobby: { type: [String], default: [] },
      common: { type: [String], default: [] },
      dining: { type: [String], default: [] },
      facilities: { type: [String], default: [] },
      roomBedroom: { type: [String], default: [] },
      roomBathroom: { type: [String], default: [] },
      roomBeds: { type: [String], default: [] },
      roomViews: { type: [String], default: [] },
      roomOther: { type: [String], default: [] },
    },

    // Property Videos - strictly maximum 2
    videos: {
      type: [videoSchema],
      default: [],
      validate: {
        validator: (v: unknown[]) => v.length <= 2,
        message: "A property can have a maximum of 2 property videos.",
      },
    },

    // Policies
    checkInTime: {
      type: String,
      trim: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: "14:00",
      required: true,
    },

    checkOutTime: {
      type: String,
      trim: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: "11:00",
      required: true,
    },

    policies: {
      checkInTime: { type: String, default: "14:00" },
      checkOutTime: { type: String, default: "11:00" },
      cancellationPolicy: {
        type: String,
        enum: ["flexible", "moderate", "strict"],
        default: "flexible",
      },
      cancellationDetails: {
        type: String,
        default: "Full refund if cancelled up to 24 hours prior to check-in.",
      },
      houseRules: {
        petsAllowed: { type: Boolean, default: false },
        smokingAllowed: { type: Boolean, default: false },
        partiesAllowed: { type: Boolean, default: false },
        alcoholPolicy: { type: String, default: "not_allowed" },
        additionalRules: { type: [String], default: [] },
      },
      childAndExtraBedPolicy: {
        childrenAllowed: { type: Boolean, default: true },
        childPolicyDetails: { type: String, default: "" },
        extraBedAvailable: { type: Boolean, default: false },
        extraBedPrice: { type: Number, min: 0, default: 0 },
        maxExtraBeds: { type: Number, min: 0, max: 10, default: 0 },
      },
    },

    // Finance Details (RESTRICTED - select: false on public endpoints)
    finance: {
      type: {
        accountHolderName: { type: String, trim: true, maxlength: 150, default: "" },
        accountNumber: { type: String, trim: true, maxlength: 30, default: "" },
        bankName: { type: String, trim: true, maxlength: 100, default: "" },
        ifscCode: { type: String, trim: true, uppercase: true, maxlength: 15, default: "" },
        verificationStatus: {
          type: String,
          enum: ["submitted", "pending", "verified"],
          default: "submitted",
        },
      },
      select: false,
    },

    // Legal Details (RESTRICTED - select: false on public endpoints)
    legal: {
      type: {
        panNumber: { type: String, trim: true, uppercase: true, maxlength: 10, default: "" },
        gstRegistered: { type: Boolean, default: false },
        gstin: { type: String, trim: true, uppercase: true, maxlength: 15, default: "" },
        documents: { type: [legalDocumentSchema], default: [] },
      },
      select: false,
    },

    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
      index: true,
    },

    verificationNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },

    adminEditedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    adminEditedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

propertySchema.index({
  verificationStatus: 1,
  isActive: 1,
  city: 1,
  propertyType: 1,
});

propertySchema.index({ ownerId: 1, createdAt: -1 });

export type PropertyDocument = InferSchemaType<typeof propertySchema>;

const Property = mongoose.model("Property", propertySchema);

export default Property;

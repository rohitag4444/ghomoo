
import mongoose, { Schema, type InferSchemaType } from "mongoose";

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
        "other",
      ],
      required: true,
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
    },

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
          items.length <= 30 && items.every((item) => item.length > 0),
        message: "A property can have up to 30 valid image URLs.",
      },
    },

    contactPhone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },

    checkInTime: {
      type: String,
      trim: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: "12:00",
      required: true,
    },

    checkOutTime: {
      type: String,
      trim: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
      default: "11:00",
      required: true,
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

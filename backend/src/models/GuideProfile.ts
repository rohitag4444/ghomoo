import mongoose, { Schema, type InferSchemaType } from "mongoose";

const guideProfileSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      immutable: true,
    },

    bio: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },

    location: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    city: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    state: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    languages: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 50,
        },
      ],
      default: [],
      validate: {
        validator: (languages: string[]) =>
          languages.length <= 20 &&
          languages.every((language) => language.length > 0),
        message: "A guide can list up to 20 valid languages",
      },
    },

    specializations: {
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
          items.length <= 20 &&
          items.every((item) => item.length > 0),
        message: "A guide can list up to 20 valid specializations",
      },
    },

    experienceYears: {
      type: Number,
      min: 0,
      max: 80,
      default: 0,
    },

    supportingInformation: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    hourlyRate: {
      type: Number,
      min: 0,
      max: 1000000,
      default: 0,
    },

    dailyRate: {
      type: Number,
      min: 0,
      max: 1000000,
      default: 0,
    },

    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
    },

    verificationNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    isAvailable: {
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

guideProfileSchema.index({
  verificationStatus: 1,
  isAvailable: 1,
  city: 1,
});

export type GuideProfileDocument = InferSchemaType<
  typeof guideProfileSchema
>;

const GuideProfile = mongoose.model(
  "GuideProfile",
  guideProfileSchema
);

export default GuideProfile;

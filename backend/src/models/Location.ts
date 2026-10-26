
import mongoose, { Schema, type InferSchemaType } from "mongoose";

const locationSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },

    country: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    countryCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 2,
    },

    state: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    timezone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    currencyCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 3,
      maxlength: 3,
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
  },
);

// A city slug must be unique within its country.
locationSchema.index(
  { countryCode: 1, slug: 1 },
  { unique: true },
);

// Supports filtering active locations by country and state.
locationSchema.index({
  isActive: 1,
  countryCode: 1,
  state: 1,
});

export type LocationDocument = InferSchemaType<typeof locationSchema>;

const Location = mongoose.model("Location", locationSchema);

export default Location;



import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { randomUUID } from "node:crypto";

const propertyBookingSchema = new Schema(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      default: () =>
        `GH-P-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    },

    travellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
      index: true,
    },

    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      immutable: true,
      index: true,
    },

    checkIn: {
      type: Date,
      required: true,
      immutable: true,
    },

    checkOut: {
      type: Date,
      required: true,
      immutable: true,
    },

    guests: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: "Guests must be a whole number.",
      },
      immutable: true,
    },

    days: {
      type: Number,
      required: true,
      min: 1,
      max: 365,
      immutable: true,
      validate: {
        validator: Number.isInteger,
        message: "Days must be a whole number.",
      },
    },

    pricePerDay: {
      type: Number,
      required: true,
      min: 0,
      max: 1000000,
      immutable: true,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      max: 365000000,
      immutable: true,
    },

    currencyCode: {
      type: String,
      required: true,
      enum: ["INR"],
      default: "INR",
      immutable: true,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "rejected",
        "cancelled",
        "completed",
        "expired",
      ],
      default: "pending",
      required: true,
      index: true,
    },

    specialRequests: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },

    respondedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    idempotencyKey: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
      maxlength: 128,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

propertyBookingSchema.index({ travellerId: 1, createdAt: -1 });

propertyBookingSchema.index({
  propertyId: 1,
  status: 1,
  checkIn: 1,
  checkOut: 1,
});

propertyBookingSchema.index({ status: 1, expiresAt: 1 });

propertyBookingSchema.index({
  travellerId: 1,
  propertyId: 1,
  checkIn: 1,
  checkOut: 1,
  status: 1,
});

export type PropertyBookingDocument = InferSchemaType<
  typeof propertyBookingSchema
>;

const PropertyBooking = mongoose.model(
  "PropertyBooking",
  propertyBookingSchema,
);

export default PropertyBooking;


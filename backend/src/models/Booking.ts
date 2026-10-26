
import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { randomUUID } from "node:crypto";

const bookingSchema = new Schema(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      default: () =>
        `GH-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    },

    // Traveller who requested the booking
    travellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true,
    },

    // Guide who will provide the service
    guideId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true,
    },

    locationId: {
      type: Schema.Types.ObjectId,
      ref: "Location",
      required: true,
      index: true,
      immutable: true,
    },

    startTime: {
      type: Date,
      required: true,
      index: true,
    },

    endTime: {
      type: Date,
      required: true,
    },

    participants: {
      type: Number,
      required: true,
      min: 1,
      max: 10000,
      validate: {
        validator: Number.isInteger,
        message: "Participants must be a whole number.",
      },
    },

    // Price per hour or day, captured when the request is created
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
      max: 10000000,
      immutable: true,
    },

    // Total amount calculated by the backend
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      max: 100000000,
    },

    currencyCode: {
      type: String,
      required: true,
      uppercase: true,
      match: /^[A-Z]{3}$/,
      immutable: true,
    },

    rateType: {
      type: String,
      enum: ["hourly", "daily"],
      required: true,
      immutable: true,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "declined",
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
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Traveller booking history
bookingSchema.index({ travellerId: 1, createdAt: -1 });

// Guide's booking requests
bookingSchema.index({ guideId: 1, status: 1, startTime: 1 });

// Find overlapping bookings efficiently
bookingSchema.index({ guideId: 1, status: 1, startTime: 1, endTime: 1 });

// Pending booking expiry checks
bookingSchema.index({ status: 1, expiresAt: 1 });

export type BookingDocument = InferSchemaType<typeof bookingSchema>;

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;


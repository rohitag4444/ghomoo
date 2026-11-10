import mongoose, { Schema, type InferSchemaType } from "mongoose";

const guideRequestSchema = new Schema(
  {
    travellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true,
    },
    destination: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    preferredDate: {
      type: Date,
      required: true,
      index: true,
    },
    duration: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    travellersCount: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
      default: 1,
    },
    language: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    interests: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 100,
        },
      ],
      default: [],
    },
    budget: {
      type: Number,
      min: 0,
      default: null,
    },
    additionalRequirements: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    status: {
      type: String,
      enum: ["open", "accepted", "cancelled", "completed"],
      default: "open",
      required: true,
      index: true,
    },
    acceptedGuideId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    declinedGuideIds: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "User",
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export type GuideRequestDocument = InferSchemaType<typeof guideRequestSchema>;

const GuideRequest = mongoose.model("GuideRequest", guideRequestSchema);

export default GuideRequest;


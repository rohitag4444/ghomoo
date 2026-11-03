import mongoose, { Schema, type InferSchemaType } from "mongoose";

const experienceSessionSchema = new Schema(
  {
    experienceId: {
      type: Schema.Types.ObjectId,
      ref: "Experience",
      required: true,
      immutable: true,
      index: true,
    },

    startTime: {
      type: Date,
      required: true,
    },

    endTime: {
      type: Date,
      required: true,
    },

    timezone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 10000,
    },

    bookedParticipants: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      max: 10000,
    },

    status: {
      type: String,
      enum: ["scheduled", "cancelled", "completed"],
      default: "scheduled",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// One experience cannot have duplicate sessions
// with the same start time.
experienceSessionSchema.index(
  {
    experienceId: 1,
    startTime: 1,
  },
  {
    unique: true,
  }
);

// Useful for finding sessions of an experience
// within a date range.
experienceSessionSchema.index({
  experienceId: 1,
  status: 1,
  startTime: 1,
});

// Validate the session time and capacity.
experienceSessionSchema.pre("validate", function () {
  if (
    this.startTime instanceof Date &&
    this.endTime instanceof Date &&
    this.endTime <= this.startTime
  ) {
    this.invalidate(
      "endTime",
      "Session end time must be after start time."
    );
  }

  if (this.bookedParticipants > this.capacity) {
    this.invalidate(
      "bookedParticipants",
      "Booked participants cannot exceed session capacity."
    );
  }
});

export type ExperienceSessionDocument = InferSchemaType<
  typeof experienceSessionSchema
>;

const ExperienceSession = mongoose.model(
  "ExperienceSession",
  experienceSessionSchema
);

export default ExperienceSession;
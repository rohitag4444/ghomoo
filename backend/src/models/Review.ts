import mongoose, { Schema, type InferSchemaType } from "mongoose";

const reviewSchema = new Schema(
{
userId: {
type: Schema.Types.ObjectId,
ref: "User",
required: true,
immutable: true,
index: true,
},


bookingId: {
  type: Schema.Types.ObjectId,
  ref: "Booking",
  required: true,
  immutable: true,
},

guideId: {
  type: Schema.Types.ObjectId,
  ref: "User",
  required: true,
  immutable: true,
  index: true,
},

rating: {
  type: Number,
  required: true,
  min: 1,
  max: 5,
  validate: {
    validator: (value: number) => Number.isInteger(value),
    message: "Rating must be a whole number between 1 and 5.",
  },
},

title: {
  type: String,
  trim: true,
  maxlength: 120,
  default: "",
},

comment: {
  type: String,
  required: true,
  trim: true,
  minlength: 10,
  maxlength: 2000,
},

images: {
  type: [{ type: String, trim: true, maxlength: 2048 }],
  default: [],
  validate: {
    validator: (images: string[]) => images.length <= 5,
    message: "A review can have at most 5 images.",
  },
},

isVisible: {
  type: Boolean,
  default: true,
  required: true,
  index: true,
},

moderatedAt: {
  type: Date,
  default: null,
},

moderationReason: {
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

// One review per booking.
reviewSchema.index({ bookingId: 1 }, { unique: true });

reviewSchema.index({ guideId: 1, isVisible: 1, createdAt: -1 });

// Efficient user review listings.
reviewSchema.index({
userId: 1,
createdAt: -1,
});

export type ReviewDocument = InferSchemaType<typeof reviewSchema>;

const Review = mongoose.model("Review", reviewSchema);

export default Review;

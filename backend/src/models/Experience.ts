import mongoose, { Schema, type InferSchemaType } from "mongoose";

const experienceSchema = new Schema(
{
title: {
type: String,
required: true,
trim: true,
maxlength: 150,
},

slug: {
  type: String,
  required: true,
  trim: true,
  lowercase: true,
  maxlength: 180,
},

locationId: {
  type: Schema.Types.ObjectId,
  ref: "Location",
  required: true,
  index: true,
},

destinationId: {
  type: Schema.Types.ObjectId,
  ref: "Destination",
  default: null,
  index: true,
},

shortDescription: {
  type: String,
  required: true,
  trim: true,
  maxlength: 300,
},

description: {
  type: String,
  required: true,
  trim: true,
  maxlength: 10000,
},

category: {
  type: String,
  required: true,
  enum: [
    "food",
    "adventure",
    "heritage",
    "nature",
    "culture",
    "nightlife",
    "workshop",
    "guided-tour",
    "other",
  ],
},

images: {
  type: [{ type: String, trim: true, maxlength: 2048 }],
  default: [],
  validate: {
    validator: (images: string[]) => images.length <= 20,
    message: "An experience can have at most 20 images.",
  },
},

price: {
  type: Number,
  required: true,
  min: 0,
  max: 10000000,
},

currencyCode: {
  type: String,
  required: true,
  trim: true,
  uppercase: true,
  match: /^[A-Z]{3}$/,
},

durationMinutes: {
  type: Number,
  required: true,
  min: 15,
  max: 10080,
},

maxParticipants: {
  type: Number,
  required: true,
  min: 1,
  max: 10000,
},

minParticipants: {
  type: Number,
  default: 1,
  min: 1,
  validate: {
    validator: function (this: { maxParticipants?: number }, value: number) {
      return value <= (this.maxParticipants ?? 10000);
    },
    message: "Minimum participants cannot exceed maximum participants.",
  },
},

languages: {
  type: [{ type: String, trim: true, lowercase: true, maxlength: 40 }],
  default: ["english"],
  validate: {
    validator: (languages: string[]) =>
      languages.length <= 20 &&
      languages.every((language) => language.length > 0),
    message: "Provide up to 20 valid languages.",
  },
},

includedItems: {
  type: [{ type: String, trim: true, maxlength: 200 }],
  default: [],
  validate: {
    validator: (items: string[]) => items.length <= 30,
    message: "An experience can have at most 30 included items.",
  },
},

meetingPoint: {
  type: String,
  trim: true,
  maxlength: 500,
  default: "",
},

cancellationPolicy: {
  type: String,
  trim: true,
  maxlength: 2000,
  default: "",
},

isFeatured: {
  type: Boolean,
  default: false,
  required: true,
},

isActive: {
  type: Boolean,
  default: true,
  required: true,
},

createdBy: {
  type: Schema.Types.ObjectId,
  ref: "User",
  required: true,
},


},
{
timestamps: true,
versionKey: false,
}
);

experienceSchema.index(
{ locationId: 1, slug: 1 },
{ unique: true }
);

experienceSchema.index({
locationId: 1,
isActive: 1,
category: 1,
});

experienceSchema.index({
locationId: 1,
isActive: 1,
isFeatured: 1,
});

experienceSchema.index({
destinationId: 1,
isActive: 1,
});

experienceSchema.index({
locationId: 1,
isActive: 1,
price: 1,
});

export type ExperienceDocument = InferSchemaType<
typeof experienceSchema

> ;

const Experience = mongoose.model("Experience", experienceSchema);

export default Experience;

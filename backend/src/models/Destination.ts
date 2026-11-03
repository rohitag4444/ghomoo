import mongoose, {
  Schema,
  type InferSchemaType,
} from "mongoose";

const destinationSchema = new Schema(
  {
    name: {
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
        validator: (images: string[]) => images.length <= 20,
        message: "A destination can have at most 20 images.",
      },
    },

    category: {
      type: String,
      required: true,
      enum: [
        "heritage",
        "nature",
        "adventure",
        "food",
        "religious",
        "shopping",
        "entertainment",
        "other",
      ],
    },

    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          maxlength: 40,
        },
      ],
      default: [],
      validate: {
        validator: (tags: string[]) => tags.length <= 30,
        message: "A destination can have at most 30 tags.",
      },
    },

    bestTimeToVisit: {
      type: [String],
      default: [],
      validate: {
        validator: (months: string[]) =>
          months.every((month) =>
            [
              "january",
              "february",
              "march",
              "april",
              "may",
              "june",
              "july",
              "august",
              "september",
              "october",
              "november",
              "december",
            ].includes(month.toLowerCase()),
          ),
        message: "Invalid month in bestTimeToVisit.",
      },
    },

    estimatedVisitDurationMinutes: {
      type: Number,
      required: true,
      min: 15,
      max: 10080,
    },

    priceLevel: {
      type: String,
      enum: ["free", "budget", "moderate", "premium"],
      default: "free",
      required: true,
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
  },
);

// A slug must be unique within a location.
destinationSchema.index(
  { locationId: 1, slug: 1 },
  { unique: true },
);

// Public destination listings and category filters.
destinationSchema.index({
  locationId: 1,
  isActive: 1,
  category: 1,
});

// Featured destinations can be retrieved efficiently.
destinationSchema.index({
  locationId: 1,
  isActive: 1,
  isFeatured: 1,
});

// Tag-based filtering.
destinationSchema.index({
  locationId: 1,
  isActive: 1,
  tags: 1,
});

export type DestinationDocument =
  InferSchemaType<typeof destinationSchema>;

const Destination = mongoose.model(
  "Destination",
  destinationSchema,
);

export default Destination;
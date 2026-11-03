
import mongoose, { Schema, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    firebaseUid: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },

    profilePhotoUrl: {
      type: String,
      trim: true,
      default: "",
    },

    emailVerified: {
      type: Boolean,
      default: false,
      required: true,
    },

    role: {
      type: String,
      enum: ["traveller", "guide", "owner", "admin"],
      default: "traveller",
      required: true,
    },

    accountStatus: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
      required: true,
    },

    // Keep for compatibility with existing middleware and routes.
    // When suspending a user, also set isActive to false.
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

export type UserDocument = InferSchemaType<typeof userSchema>;

const User = mongoose.model("User", userSchema);

export default User;


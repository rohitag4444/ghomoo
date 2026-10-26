
import mongoose, { Schema, type InferSchemaType } from "mongoose";

const propertyReservationDaySchema = new Schema(
  {
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      immutable: true,
    },

    // UTC midnight representing one reserved calendar date.
    date: {
      type: Date,
      required: true,
      immutable: true,
    },

    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "PropertyBooking",
      required: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Critical protection:
// A property can have only one reservation for a particular date.
propertyReservationDaySchema.index(
  { propertyId: 1, date: 1 },
  { unique: true, name: "unique_property_reservation_day" },
);

propertyReservationDaySchema.index(
  { bookingId: 1 },
  { name: "reservation_days_by_booking" },
);

export type PropertyReservationDayDocument = InferSchemaType<
  typeof propertyReservationDaySchema
>;

const PropertyReservationDay = mongoose.model(
  "PropertyReservationDay",
  propertyReservationDaySchema,
);

export default PropertyReservationDay;


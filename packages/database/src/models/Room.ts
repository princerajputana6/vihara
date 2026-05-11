import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const RoomSchema = new Schema(
  {
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    roomNumber: { type: String, required: true },
    roomType: { type: String, required: true, enum: ["single", "double", "deluxe", "suite", "penthouse", "family"] },
    floor: Number,
    capacity: {
      adults: { type: Number, default: 1 },
      children: { type: Number, default: 0 },
      total: { type: Number, default: 1 },
    },
    amenities: { type: [String], default: [] },
    pricing: {
      // basePrice is optional at registration — admins can register rooms in
      // bulk first and configure pricing later.
      basePrice: { type: Number, default: 0 },
      seasonalRates: { type: [Schema.Types.Mixed], default: [] },
      extraPersonCharge: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ["available", "occupied", "reserved", "checkout", "maintenance", "cleaning"],
      default: "available",
      index: true,
    },
    currentGuestId: { type: Schema.Types.ObjectId, ref: "Guest", default: null },
    currentBookingId: { type: Schema.Types.ObjectId, ref: "Booking", default: null, index: true },
    qrCode: { type: String, index: true, sparse: true }, // direct QR id reference
    maintenance: {
      lastCleaned: Date,
      lastMaintenance: Date,
      nextMaintenance: Date,
      issues: { type: [Schema.Types.Mixed], default: [] },
    },
    housekeeping: {
      lastCleaned: Date,
      cleaningStatus: { type: String, enum: ["clean", "dirty", "in_progress", "inspected"], default: "clean" },
    },
    accessibility: {
      wheelchairAccessible: { type: Boolean, default: false },
      hearingImpaired: { type: Boolean, default: false },
      visuallyImpaired: { type: Boolean, default: false },
    },
    restrictions: {
      smokingAllowed: { type: Boolean, default: false },
      petsAllowed: { type: Boolean, default: false },
      minimumAge: { type: Number, default: 0 },
    },
    statistics: {
      totalBookings: { type: Number, default: 0 },
      totalRevenue: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0 },
      occupancyRate: { type: Number, default: 0 },
    },
    isActive: { type: Boolean, default: true },
    metadata: { createdBy: Schema.Types.ObjectId },
    images: { type: [String], default: [] },
  },
  { timestamps: true, collection: "rooms" },
);

RoomSchema.index({ hotelId: 1, roomNumber: 1 }, { unique: true });
RoomSchema.index({ hotelId: 1, roomType: 1 });
RoomSchema.index({ hotelId: 1, floor: 1 });

export type RoomDoc = InferSchemaType<typeof RoomSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Room: Model<RoomDoc> =
  (models.Room as Model<RoomDoc>) || model<RoomDoc>("Room", RoomSchema);

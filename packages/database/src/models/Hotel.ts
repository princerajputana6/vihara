import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

/**
 * Hotel = Tenant root for multi-tenancy. Each Hotel gets a subdomain
 * (e.g. `taj.atithira.com`). All hotel-scoped collections reference hotelId.
 */
const HotelSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    subdomain: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    type: { type: String, enum: ["hotel", "restaurant", "both"], default: "both" },

    address: {
      street: String,
      city: { type: String, index: true },
      state: { type: String, index: true },
      country: String,
      zipCode: String,
      coordinates: {
        type: { type: String, enum: ["Point"] },
        coordinates: { type: [Number], default: undefined },
      },
    },
    contact: {
      phone: String,
      email: { type: String, lowercase: true, trim: true },
      website: String,
    },

    logo: { type: String, default: null },
    images: { type: [String], default: [] },
    primaryColor: { type: String, default: "#D4A24C" },

    totalRooms: { type: Number, default: 0 },
    roomTypes: [
      {
        type: { type: String },
        count: Number,
        basePrice: Number,
      },
    ],
    hasRestaurant: { type: Boolean, default: false },
    restaurantCapacity: { type: Number, default: 0 },
    amenities: { type: [String], default: [] },

    settings: {
      checkInTime: { type: String, default: "14:00" },
      checkOutTime: { type: String, default: "11:00" },
      currency: { type: String, default: "INR" },
      timezone: { type: String, default: "Asia/Kolkata" },
      taxRate: { type: Number, default: 18 },
      serviceCharge: { type: Number, default: 10 },
      roomServiceHours: {
        start: { type: String, default: "06:00" },
        end: { type: String, default: "23:00" },
      },
      restaurantHours: {
        start: { type: String, default: "09:00" },
        end: { type: String, default: "23:00" },
      },
      autoConfirmBookings: { type: Boolean, default: false },
      allowOnlineBooking: { type: Boolean, default: true },
      requireAdvancePayment: { type: Boolean, default: false },
      advancePaymentPercentage: { type: Number, default: 20 },
      cancellationPolicy: { type: String, default: "" },
    },

    subscription: {
      plan: { type: String, enum: ["basic", "pro", "enterprise"], default: "basic" },
      isActive: { type: Boolean, default: true, index: true },
      features: { type: [String], default: [] },
      startDate: { type: Date, default: Date.now },
      endDate: Date,
    },

    status: { type: String, enum: ["active", "suspended", "trial", "expired"], default: "active", index: true },
    rating: { average: { type: Number, default: 0 }, count: { type: Number, default: 0 } },
    metadata: { createdBy: { type: Schema.Types.ObjectId, ref: "SuperAdmin" } },
  },
  { timestamps: true, collection: "hotels" },
);

HotelSchema.index({ "address.city": 1, "address.state": 1 });
HotelSchema.index({ "address.coordinates": "2dsphere" }, { sparse: true });

export type HotelDoc = InferSchemaType<typeof HotelSchema> & { _id: import("mongoose").Types.ObjectId };
export const Hotel: Model<HotelDoc> =
  (models.Hotel as Model<HotelDoc>) || model<HotelDoc>("Hotel", HotelSchema);

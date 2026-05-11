import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

/**
 * PartnerApplication = onboarding request submitted from the public partner
 * landing page. Approved applications become Hotel + Admin records.
 */
const PartnerApplicationSchema = new Schema(
  {
    businessType: {
      type: String,
      enum: ["hotel", "restaurant", "both"],
      required: true,
    },
    businessName: { type: String, required: true, trim: true },
    legalName: { type: String, trim: true },
    proposedSlug: { type: String, required: true, lowercase: true, trim: true, index: true },

    contactPerson: {
      firstName: { type: String, required: true },
      lastName: { type: String },
      designation: String,
      email: { type: String, required: true, lowercase: true, trim: true, index: true },
      phone: { type: String, required: true, trim: true },
    },

    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, default: "India" },
      zipCode: { type: String, required: true },
    },

    business: {
      gstNumber: String,
      panNumber: String,
      registrationNumber: String,
      website: String,
      yearsInBusiness: Number,
    },

    hotelDetails: {
      totalRooms: Number,
      roomTypes: [{ type: String, count: Number, basePrice: Number }],
      amenities: { type: [String], default: [] },
      starRating: Number,
    },

    restaurantDetails: {
      seatingCapacity: Number,
      cuisineTypes: { type: [String], default: [] },
      hasOnlineOrdering: Boolean,
      operatingHours: { start: String, end: String },
    },

    subscription: {
      plan: { type: String, enum: ["basic", "pro", "enterprise"], default: "basic" },
    },

    notes: String,
    rejectionReason: String,

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "info_requested"],
      default: "pending",
      index: true,
    },

    reviewedBy: { type: Schema.Types.ObjectId, ref: "SuperAdmin" },
    reviewedAt: Date,
    approvedHotelId: { type: Schema.Types.ObjectId, ref: "Hotel" },
  },
  { timestamps: true, collection: "partner_applications" },
);

export type PartnerApplicationDoc = InferSchemaType<typeof PartnerApplicationSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const PartnerApplication: Model<PartnerApplicationDoc> =
  (models.PartnerApplication as Model<PartnerApplicationDoc>) ||
  model<PartnerApplicationDoc>("PartnerApplication", PartnerApplicationSchema);

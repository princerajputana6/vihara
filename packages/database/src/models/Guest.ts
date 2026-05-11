import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const GuestSchema = new Schema(
  {
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    personalInfo: {
      firstName: { type: String, required: true },
      lastName: String,
      email: { type: String, lowercase: true, trim: true },
      phone: String,
      dateOfBirth: Date,
      nationality: String,
      language: { type: String, default: "en" },
    },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
    },
    identification: {
      type: { type: String, enum: ["passport", "aadhaar", "drivers_license", "voter_id", "other"] },
      number: String,
      issuingCountry: String,
      expiryDate: Date,
      documentImage: String,
    },
    loyaltyProgram: {
      membershipNumber: { type: String, sparse: true, index: true },
      tier: { type: String, enum: ["bronze", "silver", "gold", "platinum"], default: "bronze" },
      points: { type: Number, default: 0 },
      totalPointsEarned: { type: Number, default: 0 },
      totalPointsRedeemed: { type: Number, default: 0 },
    },
    statistics: {
      totalStays: { type: Number, default: 0 },
      totalSpent: { type: Number, default: 0 },
      averageStayDuration: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0 },
    },
    preferences: {
      roomType: String,
      bedType: String,
      smokingPreference: { type: String, enum: ["smoking", "non_smoking"], default: "non_smoking" },
      dietaryRestrictions: { type: [String], default: [] },
      floorPreference: { type: String, default: "no_preference" },
      communicationPreference: {
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
        phone: { type: Boolean, default: false },
      },
    },
    companyInfo: {
      isBusinessGuest: { type: Boolean, default: false },
      companyName: String,
      gstNumber: String,
    },
    blacklisted: {
      isBlacklisted: { type: Boolean, default: false, index: true },
      reason: String,
      blacklistedAt: Date,
      blacklistedBy: { type: Schema.Types.ObjectId },
    },
    isActive: { type: Boolean, default: true, index: true },
    metadata: { source: { type: String, default: "walk_in" } },
    notes: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true, collection: "guests" },
);

GuestSchema.index({ hotelId: 1, "personalInfo.email": 1 });
GuestSchema.index({ hotelId: 1, "personalInfo.phone": 1 });
GuestSchema.index({ "personalInfo.firstName": 1, "personalInfo.lastName": 1 });

export type GuestDoc = InferSchemaType<typeof GuestSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Guest: Model<GuestDoc> =
  (models.Guest as Model<GuestDoc>) || model<GuestDoc>("Guest", GuestSchema);

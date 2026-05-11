import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

/**
 * Admin = hotel-level administrator. One Admin can manage one or more hotels
 * (the existing schema supports `managedHotels`, so we keep it).
 */
const AdminSchema = new Schema(
  {
    name: String,
    firstName: String,
    lastName: String,
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: String,
    dateOfBirth: Date,
    gender: { type: String, enum: ["male", "female", "other"] },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
    },
    employeeId: { type: String, unique: true, sparse: true, index: true },
    joiningDate: Date,
    businessType: { type: String, enum: ["hotel", "restaurant", "both"], default: "both" },
    password: { type: String, required: true, select: false },
    role: { type: String, default: "admin", index: true },
    managedHotels: [{ type: Schema.Types.ObjectId, ref: "Hotel", index: true }],
    managedRestaurants: [{ type: Schema.Types.ObjectId, ref: "Restaurant", index: true }],
    avatar: { type: String, default: null },
    permissions: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    lastLogin: Date,
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    emailVerified: { type: Boolean, default: false },
    twoFactorEnabled: { type: Boolean, default: false },
    preferences: {
      language: { type: String, default: "en" },
      timezone: { type: String, default: "Asia/Kolkata" },
      theme: { type: String, default: "light" },
      notifications: {
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
        push: { type: Boolean, default: true },
      },
    },
    accessLevel: { type: String, default: "full" },
    department: String,
    metadata: { createdBy: { type: Schema.Types.ObjectId, ref: "SuperAdmin" } },
    refreshToken: { type: String, default: null, select: false },
  },
  { timestamps: true, collection: "admins" },
);

AdminSchema.index({ role: 1, isActive: 1 });

export type AdminDoc = InferSchemaType<typeof AdminSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Admin: Model<AdminDoc> =
  (models.Admin as Model<AdminDoc>) || model<AdminDoc>("Admin", AdminSchema);

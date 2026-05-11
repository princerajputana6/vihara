import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const SuperAdminSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: String,
    password: { type: String, required: true, select: false },
    avatar: { type: String, default: null },
    permissions: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    lastLogin: Date,
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    emailVerified: { type: Boolean, default: false },
    twoFactorEnabled: { type: Boolean, default: false },
    preferences: {
      language: { type: String, default: "en" },
      timezone: { type: String, default: "Asia/Kolkata" },
      theme: { type: String, default: "dark" },
      notifications: {
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: true },
        push: { type: Boolean, default: true },
      },
    },
    systemAccess: {
      canCreateHotels: { type: Boolean, default: true },
      canDeleteHotels: { type: Boolean, default: true },
      canManageBilling: { type: Boolean, default: true },
      canAccessAuditLogs: { type: Boolean, default: true },
    },
    refreshToken: { type: String, default: null, select: false },
  },
  { timestamps: true, collection: "superadmins" },
);

export type SuperAdminDoc = InferSchemaType<typeof SuperAdminSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const SuperAdmin: Model<SuperAdminDoc> =
  (models.SuperAdmin as Model<SuperAdminDoc>) || model<SuperAdminDoc>("SuperAdmin", SuperAdminSchema);

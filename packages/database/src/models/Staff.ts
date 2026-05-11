import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

/**
 * Staff covers all hotel-level non-admin roles:
 *   manager | kitchen_manager | serviceboy | inventory_staff | housekeeping
 */
const StaffSchema = new Schema(
  {
    employeeId: { type: String, unique: true, sparse: true, index: true },
    personalInfo: {
      firstName: { type: String, required: true },
      lastName: String,
      email: { type: String, required: true, lowercase: true, trim: true, index: true },
      phone: { type: String, index: true },
      dateOfBirth: Date,
      gender: { type: String, enum: ["male", "female", "other"] },
      nationality: String,
    },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
    },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      required: true,
      enum: [
        "hotel_manager",
        "manager",
        "kitchen_manager",
        "serviceboy",
        "inventory_staff",
        "housekeeping",
        "front_desk",
        "concierge",
      ],
      index: true,
    },
    department: { type: String, index: true },
    assignedHotel: { type: Schema.Types.ObjectId, ref: "Hotel", index: true },
    assignedRestaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", index: true },
    assignedAreas: { type: [String], default: [] }, // floors / sections
    employment: {
      joinDate: Date,
      employmentType: { type: String, enum: ["full_time", "part_time", "contract", "intern"] },
      salary: Number,
      workShift: { type: String, enum: ["morning", "afternoon", "evening", "night", "rotational"] },
      workingHours: { start: String, end: String },
      workingDays: [String],
      isOnProbation: { type: Boolean, default: false },
      probationPeriod: { type: Number, default: 3 },
    },
    permissions: { type: [String], default: [] },
    avatar: { type: String, default: null },
    emergencyContact: {
      name: String,
      relationship: String,
      phone: String,
      email: String,
    },
    isActive: { type: Boolean, default: true },
    lastLogin: Date,
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    preferences: {
      notifications: {
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
        push: { type: Boolean, default: true },
      },
      language: { type: String, default: "en" },
      timezone: { type: String, default: "Asia/Kolkata" },
      theme: { type: String, default: "light" },
    },
    metadata: {
      createdBy: { type: Schema.Types.ObjectId },
      createdByModel: { type: String, enum: ["SuperAdmin", "Admin", "Staff"] },
    },
    documents: { type: [Schema.Types.Mixed], default: [] },
    refreshToken: { type: String, default: null, select: false },
  },
  { timestamps: true, collection: "staffs" },
);

StaffSchema.index({ role: 1, isActive: 1 });

export type StaffDoc = InferSchemaType<typeof StaffSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Staff: Model<StaffDoc> =
  (models.Staff as Model<StaffDoc>) || model<StaffDoc>("Staff", StaffSchema);

import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const AuditLogSchema = new Schema(
  {
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", index: true },
    actorId: { type: Schema.Types.ObjectId, required: true, index: true },
    actorType: { type: String, enum: ["SuperAdmin", "Admin", "Staff", "Guest", "System"], required: true },
    actorRole: String,
    action: { type: String, required: true, index: true }, // e.g. "tenant.create", "order.update"
    resource: { type: String, index: true }, // e.g. "Order", "Hotel"
    resourceId: Schema.Types.ObjectId,
    details: { type: Schema.Types.Mixed, default: {} },
    ipAddress: String,
    userAgent: String,
    success: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "auditlogs" },
);

AuditLogSchema.index({ hotelId: 1, createdAt: -1 });

export type AuditLogDoc = InferSchemaType<typeof AuditLogSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const AuditLog: Model<AuditLogDoc> =
  (models.AuditLog as Model<AuditLogDoc>) || model<AuditLogDoc>("AuditLog", AuditLogSchema);

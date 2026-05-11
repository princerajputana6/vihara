import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const NotificationSchema = new Schema(
  {
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", index: true },
    recipientId: { type: Schema.Types.ObjectId, required: true, index: true }, // staff/admin/guest
    recipientRole: { type: String, index: true },
    type: {
      type: String,
      required: true,
      enum: [
        "new_order",
        "order_status",
        "order_ready",
        "order_assigned",
        "low_stock",
        "new_request",
        "new_booking",
        "checkin",
        "checkout",
        "system",
      ],
      index: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: Schema.Types.Mixed, default: {} }, // payload e.g. { orderId, tableId }
    channel: { type: String, enum: ["in_app", "push", "sms", "email"], default: "in_app" },
    isRead: { type: Boolean, default: false, index: true },
    readAt: Date,
    deliveredAt: Date,
    actionUrl: String,
  },
  { timestamps: true, collection: "notifications" },
);

NotificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

export type NotificationDoc = InferSchemaType<typeof NotificationSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Notification: Model<NotificationDoc> =
  (models.Notification as Model<NotificationDoc>) ||
  model<NotificationDoc>("Notification", NotificationSchema);

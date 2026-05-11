import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const OrderItemSchema = new Schema(
  {
    menuItem: { type: Schema.Types.ObjectId, ref: "MenuItem", required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    total: { type: Number, required: true },
    customizations: { type: Schema.Types.Mixed, default: {} },
    notes: String,
    status: {
      type: String,
      enum: ["pending", "preparing", "ready", "served", "cancelled"],
      default: "pending",
    },
  },
  { _id: true },
);

const OrderSchema = new Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant" },
    orderType: {
      type: String,
      required: true,
      enum: ["room_service", "dine_in", "takeaway", "delivery"],
      index: true,
    },
    status: {
      type: String,
      required: true,
      enum: [
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "out_for_delivery",
        "delivered",
        "served",
        "cancelled",
      ],
      default: "pending",
      index: true,
    },
    source: { type: String, enum: ["qr", "pos", "phone", "online", "staff"], default: "qr", index: true },

    customer: {
      guestId: { type: Schema.Types.ObjectId, ref: "Guest", default: null },
      name: String,
      phone: { type: String, index: true },
      email: String,
    },

    location: {
      tableId: { type: Schema.Types.ObjectId, ref: "Table", index: true },
      tableNumber: String,
      roomId: { type: Schema.Types.ObjectId, ref: "Room", index: true },
      roomNumber: String,
      qrId: { type: Schema.Types.ObjectId, ref: "QrCode" },
      address: String, // for delivery
    },

    items: { type: [OrderItemSchema], default: [] },

    pricing: {
      subtotal: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      serviceCharge: { type: Number, default: 0 },
      deliveryCharge: { type: Number, default: 0 },
      packagingCharge: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },

    payment: {
      method: { type: String, enum: ["cash", "card", "upi", "wallet", "online", "room_charge"] },
      status: {
        type: String,
        enum: ["pending", "paid", "failed", "refunded"],
        default: "pending",
        index: true,
      },
      transactionId: String,
      paidAt: Date,
    },

    assignedServiceBoy: { type: Schema.Types.ObjectId, ref: "Staff" },
    assignedKitchen: { type: Schema.Types.ObjectId, ref: "Staff" },

    specialInstructions: String,
    estimatedPreparationTime: Number, // minutes
    estimatedDeliveryTime: Date,

    timeline: {
      placedAt: { type: Date, default: Date.now },
      confirmedAt: Date,
      preparingAt: Date,
      readyAt: Date,
      outForDeliveryAt: Date,
      deliveredAt: Date,
      cancelledAt: Date,
    },

    rating: {
      food: Number,
      service: Number,
      comment: String,
      ratedAt: Date,
    },

    cancellation: {
      reason: String,
      cancelledBy: Schema.Types.ObjectId,
    },

    metadata: { createdBy: Schema.Types.ObjectId },
  },
  { timestamps: true, collection: "orders" },
);

OrderSchema.index({ hotelId: 1, status: 1 });
OrderSchema.index({ hotelId: 1, orderType: 1 });
OrderSchema.index({ "timeline.placedAt": -1 });

OrderSchema.pre("save", async function (next) {
  if (!this.orderNumber) {
    const count = await (this.constructor as Model<unknown>).countDocuments({});
    const today = new Date();
    const yyyy = today.getFullYear();
    this.orderNumber = `ORD-${yyyy}-${String(count + 1).padStart(6, "0")}`;
  }
  next();
});

export type OrderDoc = InferSchemaType<typeof OrderSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Order: Model<OrderDoc> =
  (models.Order as Model<OrderDoc>) || model<OrderDoc>("Order", OrderSchema);

import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const PaymentSchema = new Schema(
  {
    paymentNumber: { type: String, unique: true, index: true },
    hotel: { type: Schema.Types.ObjectId, ref: "Hotel", required: true },
    booking: { type: Schema.Types.ObjectId, ref: "Booking", index: true },
    order: { type: Schema.Types.ObjectId, ref: "Order", index: true },
    guest: { type: Schema.Types.ObjectId, ref: "Guest", index: true },
    amount: { type: Number, required: true },
    method: { type: String, enum: ["cash", "card", "upi", "wallet", "online", "bank_transfer"], required: true },
    status: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
    currency: { type: String, default: "INR" },
    transactionId: { type: String, index: true, sparse: true },
    description: String,
    refundAmount: { type: Number, default: 0 },
    refundReason: String,
    processedBy: Schema.Types.ObjectId,
    metadata: { createdBy: Schema.Types.ObjectId },
  },
  { timestamps: true, collection: "payments" },
);

PaymentSchema.index({ hotel: 1, status: 1 });

PaymentSchema.pre("save", async function (next) {
  if (!this.paymentNumber) {
    const count = await (this.constructor as Model<unknown>).countDocuments({});
    this.paymentNumber = `PAY${String(count + 1).padStart(6, "0")}`;
  }
  next();
});

export type PaymentDoc = InferSchemaType<typeof PaymentSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Payment: Model<PaymentDoc> =
  (models.Payment as Model<PaymentDoc>) || model<PaymentDoc>("Payment", PaymentSchema);

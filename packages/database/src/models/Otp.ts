import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const OtpSchema = new Schema(
  {
    identifier: { type: String, required: true, index: true }, // phone or email
    channel: { type: String, enum: ["sms", "email"], required: true },
    purpose: {
      type: String,
      enum: ["login", "register", "verify_phone", "verify_email", "password_reset", "order_confirm"],
      required: true,
    },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    consumedAt: { type: Date, default: null },
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", default: null },
    expiresAt: { type: Date, required: true, index: { expires: 0 } }, // TTL
  },
  { timestamps: true, collection: "otps" },
);

OtpSchema.index({ identifier: 1, purpose: 1, createdAt: -1 });

export type OtpDoc = InferSchemaType<typeof OtpSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Otp: Model<OtpDoc> =
  (models.Otp as Model<OtpDoc>) || model<OtpDoc>("Otp", OtpSchema);

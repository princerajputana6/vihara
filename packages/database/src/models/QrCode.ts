import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const QrCodeSchema = new Schema(
  {
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    type: { type: String, enum: ["table", "room", "menu", "custom"], required: true },
    referenceType: { type: String, enum: ["Table", "Room", "Restaurant", null], default: null },
    referenceId: { type: Schema.Types.ObjectId, default: null },
    code: { type: String, required: true, unique: true, index: true }, // short code in URL e.g. "abc123"
    url: { type: String, required: true }, // full destination URL
    qrImageUrl: String, // generated PNG hosted on Cloudinary
    label: String, // human label e.g. "Table T-01"
    scanCount: { type: Number, default: 0 },
    lastScannedAt: Date,
    isActive: { type: Boolean, default: true, index: true },
    metadata: { createdBy: Schema.Types.ObjectId },
  },
  { timestamps: true, collection: "qrcodes" },
);

QrCodeSchema.index({ hotelId: 1, type: 1 });

export type QrCodeDoc = InferSchemaType<typeof QrCodeSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const QrCode: Model<QrCodeDoc> =
  (models.QrCode as Model<QrCodeDoc>) || model<QrCodeDoc>("QrCode", QrCodeSchema);

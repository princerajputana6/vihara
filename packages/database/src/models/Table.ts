import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const TableSchema = new Schema(
  {
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", index: true },
    tableNumber: { type: String, required: true },
    floor: String,
    // Free-form so admins can use any label they want (terrace, open,
    // in-house, garden, poolside, …). Defaults preserved for backward compat.
    section: { type: String, default: "indoor", trim: true, lowercase: true },
    capacity: { type: Number, default: 4 },
    status: {
      type: String,
      enum: ["available", "occupied", "reserved", "cleaning", "out_of_service"],
      default: "available",
      index: true,
    },
    qrCodeId: { type: Schema.Types.ObjectId, ref: "QrCode", index: true },
    currentOrderId: { type: Schema.Types.ObjectId, ref: "Order" },
    isActive: { type: Boolean, default: true },
    metadata: { createdBy: Schema.Types.ObjectId },
  },
  { timestamps: true, collection: "tables" },
);

TableSchema.index({ hotelId: 1, tableNumber: 1 }, { unique: true });

export type TableDoc = InferSchemaType<typeof TableSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Table: Model<TableDoc> =
  (models.Table as Model<TableDoc>) || model<TableDoc>("Table", TableSchema);

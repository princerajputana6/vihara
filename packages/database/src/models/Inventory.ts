import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const InventorySchema = new Schema(
  {
    itemCode: { type: String, unique: true, index: true },
    name: { type: String, required: true },
    description: String,
    category: { type: String, required: true, index: true }, // housekeeping, food, beverage, etc.
    hotel: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", index: true },
    unit: { type: String, required: true }, // kg, litre, pcs, etc.
    currentStock: { type: Number, default: 0 },
    minimumStock: { type: Number, default: 0 },
    maximumStock: { type: Number, default: 0 },
    reorderLevel: { type: Number, default: 0 },
    costPrice: { type: Number, default: 0 },
    sellingPrice: { type: Number, default: 0 },
    supplier: {
      name: String,
      contact: String,
      email: String,
      address: String,
    },
    status: {
      type: String,
      enum: ["in_stock", "low_stock", "out_of_stock", "discontinued"],
      default: "in_stock",
      index: true,
    },
    location: String,
    expiryDate: { type: Date, index: true },
    lastRestockedAt: Date,
    metadata: { createdBy: Schema.Types.ObjectId },
    images: { type: [String], default: [] },
  },
  { timestamps: true, collection: "inventories" },
);

InventorySchema.index({ hotel: 1, category: 1 });

export type InventoryDoc = InferSchemaType<typeof InventorySchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Inventory: Model<InventoryDoc> =
  (models.Inventory as Model<InventoryDoc>) || model<InventoryDoc>("Inventory", InventorySchema);

import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const MenuCategorySchema = new Schema(
  {
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: String,
    image: String,
    icon: String,
    sortOrder: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true, index: true },
    availableHours: {
      start: String, // "07:00"
      end: String,   // "23:00"
      allDay: { type: Boolean, default: true },
    },
    metadata: { createdBy: Schema.Types.ObjectId },
  },
  { timestamps: true, collection: "menucategories" },
);

MenuCategorySchema.index({ hotelId: 1, slug: 1 }, { unique: true });

export type MenuCategoryDoc = InferSchemaType<typeof MenuCategorySchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const MenuCategory: Model<MenuCategoryDoc> =
  (models.MenuCategory as Model<MenuCategoryDoc>) ||
  model<MenuCategoryDoc>("MenuCategory", MenuCategorySchema);

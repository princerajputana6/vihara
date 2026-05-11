import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const CustomizationSchema = new Schema(
  {
    name: { type: String, required: true }, // e.g., "Spice Level"
    type: { type: String, enum: ["single", "multiple"], default: "single" },
    required: { type: Boolean, default: false },
    options: [
      {
        label: { type: String, required: true }, // "Mild"
        priceDelta: { type: Number, default: 0 },
      },
    ],
  },
  { _id: false },
);

const MenuItemSchema = new Schema(
  {
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", index: true },
    category: { type: Schema.Types.ObjectId, ref: "MenuCategory", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, lowercase: true, trim: true, index: true },
    description: String,
    price: { type: Number, required: true, min: 0 },
    discountedPrice: { type: Number, min: 0 },
    images: { type: [String], default: [] },
    tags: { type: [String], default: [] }, // bestseller, spicy, vegan, etc.
    isAvailable: { type: Boolean, default: true, index: true },
    isVegetarian: { type: Boolean, default: false },
    isVegan: { type: Boolean, default: false },
    spiceLevel: { type: Number, min: 0, max: 5, default: 0 },
    preparationTime: { type: Number, default: 15 }, // minutes
    allergens: { type: [String], default: [] },
    nutritionInfo: {
      calories: Number,
      protein: Number,
      carbs: Number,
      fat: Number,
      fiber: Number,
    },
    customizations: { type: [CustomizationSchema], default: [] },
    sortOrder: { type: Number, default: 0 },
    statistics: {
      orderCount: { type: Number, default: 0 },
      revenue: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0 },
      ratingCount: { type: Number, default: 0 },
    },
    metadata: { createdBy: Schema.Types.ObjectId },
  },
  { timestamps: true, collection: "menuitems" },
);

MenuItemSchema.index({ hotelId: 1, isAvailable: 1, category: 1 });
MenuItemSchema.index({ hotelId: 1, name: "text", description: "text" });

export type MenuItemDoc = InferSchemaType<typeof MenuItemSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const MenuItem: Model<MenuItemDoc> =
  (models.MenuItem as Model<MenuItemDoc>) || model<MenuItemDoc>("MenuItem", MenuItemSchema);

import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const dayHoursSchema = new Schema(
  { open: String, close: String, isOpen: { type: Boolean, default: true } },
  { _id: false },
);

const RestaurantSchema = new Schema(
  {
    name: { type: String, required: true },
    description: String,
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    email: { type: String, lowercase: true, trim: true, index: true },
    phone: String,
    cuisine: { type: [String], default: [] },
    logo: { type: String, default: null },
    images: { type: [String], default: [] },
    settings: {
      currency: { type: String, default: "INR" },
      timezone: { type: String, default: "Asia/Kolkata" },
      language: { type: String, default: "en" },
      taxRate: { type: Number, default: 18 },
      serviceCharge: { type: Number, default: 10 },
      deliveryRadius: { type: Number, default: 5 },
      minimumOrderAmount: { type: Number, default: 0 },
      deliveryCharge: { type: Number, default: 0 },
      packagingCharge: { type: Number, default: 0 },
    },
    businessHours: {
      monday: dayHoursSchema,
      tuesday: dayHoursSchema,
      wednesday: dayHoursSchema,
      thursday: dayHoursSchema,
      friday: dayHoursSchema,
      saturday: dayHoursSchema,
      sunday: dayHoursSchema,
    },
    features: { type: [String], default: [] }, // dine_in, takeaway, delivery, room_service
    paymentMethods: { type: [String], default: [] },
    rating: { average: { type: Number, default: 0 }, count: { type: Number, default: 0 } },
    stats: {
      totalOrders: { type: Number, default: 0 },
      totalRevenue: { type: Number, default: 0 },
      averageOrderValue: { type: Number, default: 0 },
      popularItems: { type: [Schema.Types.Mixed], default: [] },
    },
    isActive: { type: Boolean, default: true, index: true },
    isVerified: { type: Boolean, default: false },
    metadata: { createdBy: { type: Schema.Types.ObjectId } },
  },
  { timestamps: true, collection: "restaurants" },
);

RestaurantSchema.index({ "rating.average": -1 });

export type RestaurantDoc = InferSchemaType<typeof RestaurantSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Restaurant: Model<RestaurantDoc> =
  (models.Restaurant as Model<RestaurantDoc>) || model<RestaurantDoc>("Restaurant", RestaurantSchema);

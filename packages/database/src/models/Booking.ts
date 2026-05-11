import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

const BookingSchema = new Schema(
  {
    bookingNumber: { type: String, unique: true, index: true },
    guest: { type: Schema.Types.ObjectId, ref: "Guest", required: true, index: true },
    hotel: { type: Schema.Types.ObjectId, ref: "Hotel", required: true },
    room: { type: Schema.Types.ObjectId, ref: "Room", required: true },
    checkInDate: { type: Date, required: true },
    checkOutDate: { type: Date, required: true },
    actualCheckIn: { type: Date, default: null },
    actualCheckOut: { type: Date, default: null },
    adults: { type: Number, default: 1 },
    children: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "checked_in", "checked_out", "cancelled", "no_show"],
      default: "pending",
    },
    totalAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ["pending", "partially_paid", "paid", "refunded", "failed"],
      default: "pending",
    },
    specialRequests: String,
    source: { type: String, enum: ["walk_in", "online", "phone", "agent", "ota"], default: "walk_in" },
    metadata: { createdBy: Schema.Types.ObjectId },
  },
  { timestamps: true, collection: "bookings" },
);

BookingSchema.index({ hotel: 1, status: 1 });
BookingSchema.index({ checkInDate: 1, checkOutDate: 1 });

// Auto bookingNumber
BookingSchema.pre("save", async function (next) {
  if (!this.bookingNumber) {
    const count = await (this.constructor as Model<unknown>).countDocuments({});
    this.bookingNumber = `BK${String(count + 1).padStart(6, "0")}`;
  }
  next();
});

export type BookingDoc = InferSchemaType<typeof BookingSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const Booking: Model<BookingDoc> =
  (models.Booking as Model<BookingDoc>) || model<BookingDoc>("Booking", BookingSchema);

import mongoose, { type InferSchemaType, type Model } from "mongoose";
const { Schema, model, models } = mongoose;

/**
 * Stores active refresh tokens by tokenId so we can revoke individual sessions.
 * Auto-expires via TTL on `expiresAt`.
 */
const RefreshTokenSchema = new Schema(
  {
    tokenId: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    userType: { type: String, enum: ["SuperAdmin", "Admin", "Staff", "Guest"], required: true },
    role: { type: String, required: true },
    hotelId: { type: Schema.Types.ObjectId, ref: "Hotel", default: null, index: true },
    userAgent: String,
    ip: String,
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "refreshtokens" },
);

export type RefreshTokenDoc = InferSchemaType<typeof RefreshTokenSchema> & {
  _id: import("mongoose").Types.ObjectId;
};
export const RefreshToken: Model<RefreshTokenDoc> =
  (models.RefreshToken as Model<RefreshTokenDoc>) ||
  model<RefreshTokenDoc>("RefreshToken", RefreshTokenSchema);

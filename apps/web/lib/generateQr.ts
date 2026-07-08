/**
 * In-process QR code generation — no microservice hop.
 * Used by bulk-rooms, bulk-tables, and the /api/qr/generate route.
 */
import { randomBytes } from "node:crypto";
import QRCode from "qrcode";
import { Types } from "mongoose";
import { QrCode, Table, Room } from "@atithira/database";

export type QrRefType = "Table" | "Room" | "Restaurant" | null;
export type QrType = "table" | "room" | "menu" | "custom";

export interface GenerateQrInput {
  hotelId: Types.ObjectId;
  hotelSubdomain: string;
  type: QrType;
  referenceType?: QrRefType;
  referenceId?: string;
  label?: string;
  createdBy?: Types.ObjectId;
}

export async function generateQrInProcess(input: GenerateQrInput) {
  const code = randomBytes(4).toString("hex");
  const rootDomain = process.env.ROOT_DOMAIN ?? "atithira.local";
  const url = `http://${input.hotelSubdomain}.${rootDomain}:3000/?qr=${code}`;
  const dataUrl = await QRCode.toDataURL(url, { errorCorrectionLevel: "M", width: 512, margin: 2 });

  const refType: QrRefType =
    input.referenceType ??
    (input.type === "table" ? "Table" : input.type === "room" ? "Room" : null);

  const qr = await QrCode.create({
    hotelId: input.hotelId,
    type: input.type,
    referenceType: refType,
    referenceId: input.referenceId ? new Types.ObjectId(input.referenceId) : null,
    code,
    url,
    qrImageUrl: dataUrl,
    label: input.label,
    isActive: true,
    metadata: { createdBy: input.createdBy },
  });

  // Back-link to Table / Room
  if (refType === "Table" && input.referenceId) {
    await Table.updateOne({ _id: input.referenceId, hotelId: input.hotelId }, { qrCodeId: qr._id }).exec();
  }
  if (refType === "Room" && input.referenceId) {
    await Room.updateOne({ _id: input.referenceId, hotelId: input.hotelId }, { qrCode: code }).exec();
  }

  return qr;
}

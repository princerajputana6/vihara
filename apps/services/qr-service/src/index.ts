import { Router } from "express";
import { z } from "zod";
import QRCode from "qrcode";
import { randomBytes } from "node:crypto";
import {
  startService,
  asyncHandler,
  ok,
  BadRequest,
  NotFound,
  envInt,
  optionalEnv,
  requireAuth,
  requireHotel,
} from "@atithira/shared-utils";
import { connectDb, QrCode, Hotel, Table, Room } from "@atithira/database";
import { Types } from "mongoose";

const router = Router();

const generateSchema = z.object({
  type: z.enum(["table", "room", "menu", "custom"]),
  // Explicit reference type so callers can attach a Restaurant to a "menu"
  // QR (i.e. a restaurant-scoped menu landing). When omitted, we infer
  // from `type` (table → Table, room → Room).
  referenceType: z.enum(["Table", "Room", "Restaurant"]).optional(),
  referenceId: z.string().optional(),
  label: z.string().optional(),
});

router.post(
  "/api/qr/generate",
  requireAuth(["admin", "manager"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const parsed = generateSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const hotelId = new Types.ObjectId(req.user!.hotelId!);
    const hotel = await Hotel.findById(hotelId).select("subdomain").lean().exec();
    if (!hotel) throw NotFound("Hotel not found");

    const code = randomBytes(4).toString("hex");
    const rootDomain = optionalEnv("ROOT_DOMAIN", "atithira.local");
    const url = `http://${hotel.subdomain}.${rootDomain}:3000/?qr=${code}`;
    const dataUrl = await QRCode.toDataURL(url, { errorCorrectionLevel: "M", width: 512, margin: 2 });

    const refType =
      parsed.data.referenceType ??
      (parsed.data.type === "table"
        ? "Table"
        : parsed.data.type === "room"
        ? "Room"
        : null);

    const qr = await QrCode.create({
      hotelId,
      type: parsed.data.type,
      referenceType: refType,
      referenceId: parsed.data.referenceId ? new Types.ObjectId(parsed.data.referenceId) : null,
      code,
      url,
      qrImageUrl: dataUrl,
      label: parsed.data.label,
      isActive: true,
    });

    // Link back to Table/Room
    if (refType === "Table" && parsed.data.referenceId) {
      await Table.updateOne({ _id: parsed.data.referenceId, hotelId }, { qrCodeId: qr._id }).exec();
    }
    if (refType === "Room" && parsed.data.referenceId) {
      await Room.updateOne({ _id: parsed.data.referenceId, hotelId }, { qrCode: code }).exec();
    }

    return ok(res, qr, 201);
  }),
);

router.get(
  "/api/qr/list",
  requireAuth(),
  requireHotel,
  asyncHandler(async (req, res) => {
    const list = await QrCode.find({ hotelId: new Types.ObjectId(req.user!.hotelId!) })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return ok(res, list);
  }),
);

// Public resolve endpoint — returns the QR + minimal hotel hint so the
// customer menu page can fetch by slug without an extra round-trip.
router.get(
  "/api/qr/resolve/:code",
  asyncHandler(async (req, res) => {
    const qr = await QrCode.findOne({ code: req.params.code, isActive: true }).lean().exec();
    if (!qr) throw NotFound("QR code not found");
    const hotel = await Hotel.findById(qr.hotelId)
      .select("_id name slug subdomain primaryColor logo")
      .lean()
      .exec();
    return ok(res, { ...qr, hotel });
  }),
);

await startService({
  name: "qr-service",
  port: envInt("QR_SERVICE_PORT", 4006),
  connectDb,
  routes: (app) => app.use(router),
});

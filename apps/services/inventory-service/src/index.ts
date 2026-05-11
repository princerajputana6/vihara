import { Router } from "express";
import { z } from "zod";
import {
  startService,
  asyncHandler,
  ok,
  BadRequest,
  NotFound,
  envInt,
  requireAuth,
  requireHotel,
} from "@atithira/shared-utils";
import { connectDb, Inventory, Notification } from "@atithira/database";
import { Types } from "mongoose";

const router = Router();

const itemSchema = z.object({
  itemCode: z.string().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  category: z.string().min(1),
  unit: z.string().min(1),
  currentStock: z.number().nonnegative().optional(),
  minimumStock: z.number().nonnegative().optional(),
  maximumStock: z.number().nonnegative().optional(),
  reorderLevel: z.number().nonnegative().optional(),
  costPrice: z.number().nonnegative().optional(),
  sellingPrice: z.number().nonnegative().optional(),
  supplier: z
    .object({
      name: z.string().optional(),
      contact: z.string().optional(),
      email: z.string().optional(),
      address: z.string().optional(),
    })
    .optional(),
  location: z.string().optional(),
  expiryDate: z.string().datetime().optional(),
});

router.get(
  "/api/inventory",
  requireAuth(),
  requireHotel,
  asyncHandler(async (req, res) => {
    const hotel = new Types.ObjectId(req.user!.hotelId!);
    const { category, status } = req.query as Record<string, string>;
    const q: Record<string, unknown> = { hotel };
    if (category) q.category = category;
    if (status) q.status = status;
    const items = await Inventory.find(q).sort({ name: 1 }).lean().exec();
    return ok(res, items);
  }),
);

router.post(
  "/api/inventory",
  requireAuth(["admin", "manager", "inventory_staff"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const parsed = itemSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const hotel = new Types.ObjectId(req.user!.hotelId!);
    const item = await Inventory.create({
      ...parsed.data,
      hotel,
      itemCode: parsed.data.itemCode ?? `ITM-${Date.now().toString(36).toUpperCase()}`,
    });
    return ok(res, item, 201);
  }),
);

const adjustSchema = z.object({
  delta: z.number(), // positive for restock, negative for consumption
  reason: z.string().optional(),
});

router.patch(
  "/api/inventory/:id/adjust",
  requireAuth(["admin", "manager", "inventory_staff", "kitchen_manager"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const parsed = adjustSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const hotel = new Types.ObjectId(req.user!.hotelId!);

    const item = await Inventory.findOne({ _id: req.params.id, hotel }).exec();
    if (!item) throw NotFound("Item not found");

    item.currentStock = Math.max(0, (item.currentStock ?? 0) + parsed.data.delta);
    if (parsed.data.delta > 0) item.lastRestockedAt = new Date();
    item.status =
      item.currentStock <= 0
        ? "out_of_stock"
        : item.currentStock <= (item.minimumStock ?? 0)
        ? "low_stock"
        : "in_stock";
    await item.save();

    if (item.status === "low_stock" || item.status === "out_of_stock") {
      await Notification.create({
        hotelId: hotel,
        recipientId: hotel,
        recipientRole: "inventory_staff",
        type: "low_stock",
        title: `${item.name} ${item.status === "out_of_stock" ? "is out of stock" : "is low"}`,
        message: `Current stock: ${item.currentStock} ${item.unit}`,
        data: { itemId: item._id },
      });
    }

    return ok(res, item);
  }),
);

router.delete(
  "/api/inventory/:id",
  requireAuth(["admin", "manager"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const hotel = new Types.ObjectId(req.user!.hotelId!);
    const deleted = await Inventory.findOneAndDelete({ _id: req.params.id, hotel }).exec();
    if (!deleted) throw NotFound("Item not found");
    return ok(res, { deleted: true });
  }),
);

// Low-stock alert list
router.get(
  "/api/inventory/alerts/low-stock",
  requireAuth(),
  requireHotel,
  asyncHandler(async (req, res) => {
    const hotel = new Types.ObjectId(req.user!.hotelId!);
    const items = await Inventory.find({
      hotel,
      status: { $in: ["low_stock", "out_of_stock"] },
    })
      .lean()
      .exec();
    return ok(res, items);
  }),
);

await startService({
  name: "inventory-service",
  port: envInt("INVENTORY_SERVICE_PORT", 4004),
  connectDb,
  routes: (app) => app.use(router),
});

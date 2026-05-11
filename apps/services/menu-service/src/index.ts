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
import { connectDb, MenuCategory, MenuItem, Hotel } from "@atithira/database";
import { Types } from "mongoose";

const router = Router();

// ---------- Public menu (by hotel slug or ID) ----------
// IMPORTANT: this catch-all path goes LAST so concrete routes like
// /api/menu/items and /api/menu/categories aren't accidentally matched here.
router.get(
  "/api/menu/by-slug/:hotelSlug",
  asyncHandler(async (req, res) => {
    const { hotelSlug } = req.params;
    const hotel = await Hotel.findOne({
      $or: [{ slug: hotelSlug }, { subdomain: hotelSlug }],
    })
      .select("_id name slug logo primaryColor settings")
      .lean()
      .exec();
    if (!hotel) throw NotFound("Hotel not found");

    const [categories, items] = await Promise.all([
      MenuCategory.find({ hotelId: hotel._id, isActive: true }).sort({ sortOrder: 1 }).lean().exec(),
      MenuItem.find({ hotelId: hotel._id, isAvailable: true }).sort({ sortOrder: 1 }).lean().exec(),
    ]);

    return ok(res, { hotel, categories, items });
  }),
);

// ---------- Authenticated CRUD ----------
const itemSchema = z.object({
  category: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().optional(),
  description: z.string().optional(),
  price: z.number().nonnegative(),
  discountedPrice: z.number().nonnegative().optional(),
  images: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  isVegetarian: z.boolean().optional(),
  spiceLevel: z.number().min(0).max(5).optional(),
  preparationTime: z.number().optional(),
  isAvailable: z.boolean().optional(),
});

router.post(
  "/api/menu/items",
  requireAuth(["admin", "manager", "kitchen_manager"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const parsed = itemSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const item = await MenuItem.create({
      ...parsed.data,
      hotelId: new Types.ObjectId(req.user!.hotelId!),
      slug:
        parsed.data.slug ??
        parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    });
    return ok(res, item, 201);
  }),
);

router.put(
  "/api/menu/items/:id",
  requireAuth(["admin", "manager", "kitchen_manager"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const updated = await MenuItem.findOneAndUpdate(
      { _id: req.params.id, hotelId: new Types.ObjectId(req.user!.hotelId!) },
      req.body,
      { new: true },
    ).exec();
    if (!updated) throw NotFound("Item not found");
    return ok(res, updated);
  }),
);

router.delete(
  "/api/menu/items/:id",
  requireAuth(["admin", "manager"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const deleted = await MenuItem.findOneAndDelete({
      _id: req.params.id,
      hotelId: new Types.ObjectId(req.user!.hotelId!),
    }).exec();
    if (!deleted) throw NotFound("Item not found");
    return ok(res, { deleted: true });
  }),
);

router.patch(
  "/api/menu/items/:id/availability",
  requireAuth(["admin", "manager", "kitchen_manager"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const isAvailable = !!req.body?.isAvailable;
    const updated = await MenuItem.findOneAndUpdate(
      { _id: req.params.id, hotelId: new Types.ObjectId(req.user!.hotelId!) },
      { isAvailable },
      { new: true },
    ).exec();
    if (!updated) throw NotFound("Item not found");
    return ok(res, updated);
  }),
);

// ---------- Categories ----------
const categorySchema = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  sortOrder: z.number().optional(),
});

router.post(
  "/api/menu/categories",
  requireAuth(["admin", "manager"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const cat = await MenuCategory.create({
      ...parsed.data,
      hotelId: new Types.ObjectId(req.user!.hotelId!),
      slug:
        parsed.data.slug ??
        parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    });
    return ok(res, cat, 201);
  }),
);

router.get(
  "/api/menu/categories",
  requireAuth(),
  requireHotel,
  asyncHandler(async (req, res) => {
    const cats = await MenuCategory.find({ hotelId: new Types.ObjectId(req.user!.hotelId!) })
      .sort({ sortOrder: 1 })
      .lean()
      .exec();
    return ok(res, cats);
  }),
);

await startService({
  name: "menu-service",
  port: envInt("MENU_SERVICE_PORT", 4003),
  connectDb,
  routes: (app) => app.use(router),
});

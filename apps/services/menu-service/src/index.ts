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
      .select("_id name slug subdomain type logo images primaryColor contact address settings landing")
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

// ---------- Landing page customization (admin only) ----------
const landingSchema = z.object({
  published: z.boolean().optional(),
  sections: z.array(z.string()).optional(),
  theme: z
    .object({
      primaryColor: z.string().optional(),
      accentColor: z.string().optional(),
      mode: z.enum(["light", "dark"]).optional(),
      font: z.string().optional(),
    })
    .optional(),
  hero: z
    .object({
      headline: z.string().optional(),
      subtext: z.string().optional(),
      bannerImage: z.string().optional(),
      ctaLabel: z.string().optional(),
      overlayOpacity: z.number().min(0).max(1).optional(),
    })
    .optional(),
  about: z
    .object({
      enabled: z.boolean().optional(),
      title: z.string().optional(),
      body: z.string().optional(),
      image: z.string().optional(),
    })
    .optional(),
  gallery: z
    .object({ enabled: z.boolean().optional(), images: z.array(z.string()).optional() })
    .optional(),
  featured: z
    .object({
      enabled: z.boolean().optional(),
      title: z.string().optional(),
      itemIds: z.array(z.string()).optional(),
    })
    .optional(),
  hours: z.object({ enabled: z.boolean().optional() }).optional(),
  social: z
    .object({
      instagram: z.string().optional(),
      facebook: z.string().optional(),
      whatsapp: z.string().optional(),
      website: z.string().optional(),
    })
    .optional(),
  contact: z.object({ enabled: z.boolean().optional(), showMap: z.boolean().optional() }).optional(),
  ordering: z
    .object({
      dineIn: z.boolean().optional(),
      takeaway: z.boolean().optional(),
      delivery: z.boolean().optional(),
      showScanCta: z.boolean().optional(),
    })
    .optional(),
});

// Read the current tenant's landing config + branding (for the customizer).
router.get(
  "/api/menu/landing",
  requireAuth(["admin"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findById(req.user!.hotelId!)
      .select("_id name slug subdomain logo primaryColor landing")
      .lean()
      .exec();
    if (!hotel) throw NotFound("Hotel not found");
    return ok(res, hotel);
  }),
);

router.put(
  "/api/menu/landing",
  requireAuth(["admin"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const parsed = landingSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const data = parsed.data;

    // Coerce featured itemIds to ObjectIds, dropping anything invalid.
    const featured = data.featured
      ? {
          ...data.featured,
          itemIds: (data.featured.itemIds ?? [])
            .filter((id) => Types.ObjectId.isValid(id))
            .map((id) => new Types.ObjectId(id)),
        }
      : undefined;

    // Build a $set with dotted paths so we only touch provided fields and
    // never wipe unrelated landing sub-fields.
    const set: Record<string, unknown> = {};
    const assign = (prefix: string, obj?: Record<string, unknown>) => {
      if (!obj) return;
      for (const [k, v] of Object.entries(obj)) {
        if (v !== undefined) set[`${prefix}.${k}`] = v;
      }
    };
    if (data.published !== undefined) set["landing.published"] = data.published;
    if (data.sections !== undefined) set["landing.sections"] = data.sections;
    assign("landing.theme", data.theme);
    assign("landing.hero", data.hero);
    assign("landing.about", data.about);
    assign("landing.gallery", data.gallery);
    assign("landing.featured", featured as Record<string, unknown> | undefined);
    assign("landing.hours", data.hours);
    assign("landing.social", data.social);
    assign("landing.contact", data.contact);
    assign("landing.ordering", data.ordering);

    // Keep the top-level primaryColor in sync with the theme for legacy reads.
    if (data.theme?.primaryColor) set["primaryColor"] = data.theme.primaryColor;

    const hotel = await Hotel.findByIdAndUpdate(
      req.user!.hotelId!,
      { $set: set },
      { new: true },
    )
      .select("_id name slug landing primaryColor")
      .lean()
      .exec();
    if (!hotel) throw NotFound("Hotel not found");
    return ok(res, hotel);
  }),
);

await startService({
  name: "menu-service",
  port: envInt("MENU_SERVICE_PORT", 4003),
  connectDb,
  routes: (app) => app.use(router),
});

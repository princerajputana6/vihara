/**
 * SuperAdmin tenant CRUD: hotels are tenants in this platform.
 * All endpoints below require role=superadmin.
 */
import { Router } from "express";
import { z } from "zod";
import {
  asyncHandler,
  ok,
  BadRequest,
  NotFound,
  Conflict,
  requireAuth,
  hashPassword,
} from "@atithira/shared-utils";
import { Hotel, Admin } from "@atithira/database";
import { Types } from "mongoose";

export const tenantsRouter = Router();

const createSchema = z.object({
  name: z.string().min(2),
  slug: z.string().regex(/^[a-z0-9-]+$/, "lowercase letters, numbers, hyphens only").optional(),
  type: z.enum(["hotel", "restaurant", "both"]).optional(),
  contactEmail: z.string().email(),
  contactPhone: z.string().optional(),
  plan: z.enum(["basic", "pro", "enterprise"]).optional(),
  address: z
    .object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      country: z.string().optional(),
      zipCode: z.string().optional(),
    })
    .optional(),
  // First admin to create alongside the hotel
  admin: z
    .object({
      name: z.string().min(2),
      email: z.string().email(),
      phone: z.string().optional(),
      password: z.string().min(8),
    })
    .optional(),
});

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").substring(0, 40);
}

tenantsRouter.post(
  "/",
  requireAuth(["superadmin"]),
  asyncHandler(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const data = parsed.data;
    const slug = data.slug ?? slugify(data.name);
    if (!slug) throw BadRequest("Could not derive slug");

    const dup = await Hotel.findOne({ $or: [{ slug }, { subdomain: slug }] }).exec();
    if (dup) throw Conflict("A tenant with this slug already exists");

    const hotel = await Hotel.create({
      name: data.name,
      slug,
      subdomain: slug,
      type: data.type ?? "both",
      address: data.address,
      contact: { email: data.contactEmail, phone: data.contactPhone },
      subscription: { plan: data.plan ?? "basic", isActive: true },
      status: "active",
      metadata: { createdBy: new Types.ObjectId(req.user!.sub) },
    });

    let createdAdminId: string | undefined;
    if (data.admin) {
      const dupAdmin = await Admin.findOne({ email: data.admin.email.toLowerCase() }).exec();
      if (dupAdmin) {
        // Don't fail tenant creation; just attach if not already
        if (!dupAdmin.managedHotels?.some((id) => id.equals(hotel._id))) {
          dupAdmin.managedHotels = [...(dupAdmin.managedHotels ?? []), hotel._id];
          await dupAdmin.save();
        }
        createdAdminId = dupAdmin._id.toString();
      } else {
        const a = await Admin.create({
          name: data.admin.name,
          email: data.admin.email.toLowerCase(),
          phone: data.admin.phone,
          password: await hashPassword(data.admin.password),
          role: "admin",
          managedHotels: [hotel._id],
          isActive: true,
          emailVerified: false,
          metadata: { createdBy: new Types.ObjectId(req.user!.sub) },
        });
        createdAdminId = a._id.toString();
      }
    }

    return ok(res, { hotel, adminId: createdAdminId }, 201);
  }),
);

tenantsRouter.get(
  "/",
  requireAuth(["superadmin"]),
  asyncHandler(async (req, res) => {
    const { status, plan, q } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (plan) filter["subscription.plan"] = plan;
    if (q) filter.name = { $regex: q, $options: "i" };
    const list = await Hotel.find(filter).sort({ createdAt: -1 }).limit(100).lean().exec();
    return ok(res, list);
  }),
);

tenantsRouter.get(
  "/:id",
  requireAuth(["superadmin"]),
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findById(req.params.id).lean().exec();
    if (!hotel) throw NotFound("Tenant not found");
    return ok(res, hotel);
  }),
);

tenantsRouter.patch(
  "/:id",
  requireAuth(["superadmin"]),
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findByIdAndUpdate(req.params.id, req.body, { new: true }).exec();
    if (!hotel) throw NotFound("Tenant not found");
    return ok(res, hotel);
  }),
);

tenantsRouter.patch(
  "/:id/suspend",
  requireAuth(["superadmin"]),
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findByIdAndUpdate(
      req.params.id,
      { status: "suspended", "subscription.isActive": false },
      { new: true },
    ).exec();
    if (!hotel) throw NotFound("Tenant not found");
    return ok(res, hotel);
  }),
);

tenantsRouter.patch(
  "/:id/activate",
  requireAuth(["superadmin"]),
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findByIdAndUpdate(
      req.params.id,
      { status: "active", "subscription.isActive": true },
      { new: true },
    ).exec();
    if (!hotel) throw NotFound("Tenant not found");
    return ok(res, hotel);
  }),
);

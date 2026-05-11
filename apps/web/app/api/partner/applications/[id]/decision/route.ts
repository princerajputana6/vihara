import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { connectDb, PartnerApplication, Hotel, Admin } from "@atithira/database";
import { hashPassword } from "@atithira/shared-utils";
import { getSession } from "@/lib/session";

/**
 * Superadmin approves or rejects a partner application.
 *   - approve: creates Hotel + Admin docs, generates a temporary password
 *              (returned once to the reviewer to share securely with the
 *              partner). The partner can reset via /auth/forgot-password.
 *   - reject:  records the reason; no resources are provisioned.
 */
const schema = z.object({
  action: z.enum(["approve", "reject"]),
  reason: z.string().optional(),
});

function generateTempPassword(): string {
  // 12 chars, url-safe base64; meets the auth-service min(8) and is easy to copy
  return randomBytes(9).toString("base64url");
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "superadmin") {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Superadmin only" } },
      { status: 403 },
    );
  }

  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }

  await connectDb();
  const app = await PartnerApplication.findById(id);
  if (!app) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Application not found" } },
      { status: 404 },
    );
  }
  if (app.status !== "pending") {
    return NextResponse.json(
      { success: false, error: { code: "BAD_STATE", message: `Already ${app.status}` } },
      { status: 400 },
    );
  }

  if (parsed.data.action === "reject") {
    app.status = "rejected";
    app.rejectionReason = parsed.data.reason;
    app.reviewedAt = new Date();
    await app.save();
    return NextResponse.json({ success: true, data: { status: "rejected" } });
  }

  // approve → provision Hotel + Admin
  const cp = app.contactPerson!;
  const addr = app.address!;
  const hotel = await Hotel.create({
    name: app.businessName,
    slug: app.proposedSlug,
    subdomain: app.proposedSlug,
    type: app.businessType,
    address: { ...addr },
    contact: { email: cp.email, phone: cp.phone },
    totalRooms: app.hotelDetails?.totalRooms ?? 0,
    hasRestaurant: app.businessType !== "hotel",
    restaurantCapacity: app.restaurantDetails?.seatingCapacity ?? 0,
    amenities: app.hotelDetails?.amenities ?? [],
    subscription: { plan: app.subscription?.plan ?? "basic", isActive: true },
    status: "active",
  });

  const tempPassword = generateTempPassword();
  const admin = await Admin.create({
    name: `${cp.firstName} ${cp.lastName ?? ""}`.trim(),
    email: cp.email,
    phone: cp.phone,
    password: await hashPassword(tempPassword),
    role: "admin",
    managedHotels: [hotel._id],
    isActive: true,
    emailVerified: true,
  });

  app.status = "approved";
  app.reviewedAt = new Date();
  app.approvedHotelId = hotel._id;
  await app.save();

  return NextResponse.json({
    success: true,
    data: {
      status: "approved",
      hotelId: hotel._id.toString(),
      adminId: admin._id.toString(),
      slug: hotel.slug,
      adminEmail: cp.email,
      tempPassword, // shown once to the reviewer
    },
  });
}

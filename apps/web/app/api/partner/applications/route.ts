import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb, PartnerApplication } from "@atithira/database";
import { getSession } from "@/lib/session";

/**
 * Public POST: submit a partner application from the landing page.
 * Authenticated GET (superadmin): list applications for review.
 */

const applicationSchema = z.object({
  businessType: z.enum(["hotel", "restaurant", "both"]),
  businessName: z.string().min(2),
  legalName: z.string().optional(),
  proposedSlug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  contactPerson: z.object({
    firstName: z.string().min(1),
    lastName: z.string().optional(),
    designation: z.string().optional(),
    email: z.string().email(),
    phone: z.string().min(8),
  }),
  address: z.object({
    street: z.string().min(2),
    city: z.string().min(1),
    state: z.string().min(1),
    country: z.string().default("India"),
    zipCode: z.string().min(3),
  }),
  business: z
    .object({
      gstNumber: z.string().optional(),
      panNumber: z.string().optional(),
      registrationNumber: z.string().optional(),
      website: z.string().optional(),
      yearsInBusiness: z.number().optional(),
    })
    .optional(),
  hotelDetails: z
    .object({
      totalRooms: z.number().optional(),
      starRating: z.number().min(1).max(5).optional(),
      amenities: z.array(z.string()).optional(),
    })
    .optional(),
  restaurantDetails: z
    .object({
      seatingCapacity: z.number().optional(),
      cuisineTypes: z.array(z.string()).optional(),
      hasOnlineOrdering: z.boolean().optional(),
      operatingHours: z.object({ start: z.string(), end: z.string() }).optional(),
    })
    .optional(),
  subscription: z.object({ plan: z.enum(["basic", "pro", "enterprise"]).optional() }).optional(),
  notes: z.string().optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = applicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }
  await connectDb();

  // dup check on slug or email
  const dup = await PartnerApplication.findOne({
    $or: [
      { proposedSlug: parsed.data.proposedSlug },
      { "contactPerson.email": parsed.data.contactPerson.email.toLowerCase() },
    ],
    status: { $in: ["pending", "approved"] },
  }).lean();
  if (dup) {
    return NextResponse.json(
      { success: false, error: { code: "DUPLICATE", message: "An application with this slug or email already exists." } },
      { status: 409 },
    );
  }

  const doc = await PartnerApplication.create({
    ...parsed.data,
    contactPerson: { ...parsed.data.contactPerson, email: parsed.data.contactPerson.email.toLowerCase() },
  });

  return NextResponse.json({
    success: true,
    data: { id: doc._id.toString(), status: doc.status },
  });
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "superadmin") {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Superadmin only" } },
      { status: 403 },
    );
  }
  await connectDb();
  const list = await PartnerApplication.find().sort({ createdAt: -1 }).limit(200).lean();
  return NextResponse.json({ success: true, data: list });
}

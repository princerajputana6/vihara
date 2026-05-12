import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, MenuCategory } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager"]);

const createSchema = z.object({
  restaurantId: z.string().min(1),
  name: z.string().trim().min(1),
  description: z.string().optional(),
  icon: z.string().optional(),
  sortOrder: z.number().optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW.has(session.role)) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN" } }, { status: 403 });
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json({ success: false, error: { code: "NO_HOTEL" } }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }

  await connectDb();
  const d = parsed.data;
  const baseSlug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  // Ensure slug uniqueness within hotel
  let slug = baseSlug;
  let suffix = 1;
  while (await MenuCategory.exists({ hotelId: new Types.ObjectId(hotel._id), slug })) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const cat = await MenuCategory.create({
    hotelId: new Types.ObjectId(hotel._id),
    restaurantId: new Types.ObjectId(d.restaurantId),
    name: d.name,
    slug,
    description: d.description,
    icon: d.icon,
    sortOrder: d.sortOrder ?? 0,
    isActive: true,
    metadata: { createdBy: session.sub ? new Types.ObjectId(session.sub) : undefined },
  });

  return NextResponse.json({ success: true, data: cat }, { status: 201 });
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED" } }, { status: 401 });
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json({ success: false, error: { code: "NO_HOTEL" } }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const restaurantId = searchParams.get("restaurantId");

  await connectDb();
  const query: Record<string, unknown> = { hotelId: new Types.ObjectId(hotel._id) };
  if (restaurantId) query.restaurantId = new Types.ObjectId(restaurantId);

  const cats = await MenuCategory.find(query).sort({ sortOrder: 1 }).lean().exec();
  return NextResponse.json({ success: true, data: cats });
}

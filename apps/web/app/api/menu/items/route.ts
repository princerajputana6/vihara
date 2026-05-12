import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, MenuItem, MenuCategory } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager", "kitchen_manager"]);

const createSchema = z.object({
  restaurantId: z.string().min(1),
  category: z.string().min(1),
  name: z.string().trim().min(1),
  description: z.string().optional(),
  price: z.number().nonnegative(),
  isVegetarian: z.boolean().optional(),
  spiceLevel: z.number().min(0).max(5).optional(),
  preparationTime: z.number().optional(),
  tags: z.array(z.string()).optional(),
  isAvailable: z.boolean().optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW.has(session.role)) {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Not allowed" } },
      { status: 403 },
    );
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json(
      { success: false, error: { code: "NO_HOTEL", message: "No hotel context" } },
      { status: 400 },
    );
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
  const item = await MenuItem.create({
    hotelId: new Types.ObjectId(hotel._id),
    restaurantId: new Types.ObjectId(d.restaurantId),
    category: new Types.ObjectId(d.category),
    name: d.name,
    slug: d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    description: d.description,
    price: d.price,
    isVegetarian: d.isVegetarian ?? false,
    spiceLevel: d.spiceLevel ?? 0,
    preparationTime: d.preparationTime ?? 15,
    tags: d.tags ?? [],
    isAvailable: d.isAvailable ?? true,
    metadata: { createdBy: session.sub ? new Types.ObjectId(session.sub) : undefined },
  });

  return NextResponse.json({ success: true, data: item }, { status: 201 });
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

  const items = await MenuItem.find(query).sort({ sortOrder: 1, createdAt: -1 }).lean().exec();
  return NextResponse.json({ success: true, data: items });
}

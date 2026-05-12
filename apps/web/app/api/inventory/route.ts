import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Inventory } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW_READ = new Set(["admin", "manager", "kitchen_manager", "inventory_staff"]);
const ROLE_ALLOW_WRITE = new Set(["admin", "manager", "inventory_staff"]);

const createSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().optional(),
  category: z.string().trim().min(1),
  unit: z.string().trim().min(1),
  currentStock: z.number().nonnegative().optional(),
  minimumStock: z.number().nonnegative().optional(),
  maximumStock: z.number().nonnegative().optional(),
  reorderLevel: z.number().nonnegative().optional(),
  costPrice: z.number().nonnegative().optional(),
  supplier: z.object({
    name: z.string().optional(),
    contact: z.string().optional(),
  }).optional(),
  location: z.string().optional(),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW_READ.has(session.role)) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN" } }, { status: 403 });
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json({ success: false, error: { code: "NO_HOTEL" } }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const status = searchParams.get("status");

  await connectDb();
  const q: Record<string, unknown> = { hotel: new Types.ObjectId(hotel._id) };
  if (category) q.category = category;
  if (status) q.status = status;

  const items = await Inventory.find(q).sort({ name: 1 }).lean().exec();
  return NextResponse.json({ success: true, data: items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW_WRITE.has(session.role)) {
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
  const currentStock = d.currentStock ?? 0;
  const minimumStock = d.minimumStock ?? 0;
  const status =
    currentStock <= 0 ? "out_of_stock" : currentStock <= minimumStock ? "low_stock" : "in_stock";

  const item = await Inventory.create({
    ...d,
    hotel: new Types.ObjectId(hotel._id),
    itemCode: `ITM-${Date.now().toString(36).toUpperCase()}`,
    currentStock,
    minimumStock,
    status,
    metadata: { createdBy: session.sub ? new Types.ObjectId(session.sub) : undefined },
  });

  return NextResponse.json({ success: true, data: item }, { status: 201 });
}

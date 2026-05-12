import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Table } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";
import { generateQrInProcess } from "@/lib/generateQr";

/**
 * Register many tables in one call. Useful when setting up a restaurant
 * ("10 indoor tables, 4 terrace tables, 6 garden tables").
 *
 * groups[]:
 *   - restaurantId  (optional — hotel-wide if omitted)
 *   - section       (free-form, e.g. "terrace")
 *   - count         (how many to create)
 *   - capacity      (seats per table; default 4)
 *   - prefix        (e.g. "T-" → "T-01", "T-02"; "TR-" → "TR-01")
 *   - pad           (default 2 → "01" not "1")
 *   - startAt       (default 1)
 */
const ROLE_ALLOW = new Set(["admin", "manager"]);

const groupSchema = z.object({
  restaurantId: z.string().optional(),
  section: z.string().trim().min(1).max(40).optional(),
  count: z.number().int().min(1).max(500),
  capacity: z.number().int().min(1).optional(),
  prefix: z.string().optional(),
  pad: z.number().int().min(0).max(6).optional(),
  startAt: z.number().int().min(0).optional(),
  floor: z.string().optional(),
});

const bodySchema = z.object({
  groups: z.array(groupSchema).min(1),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW.has(session.role)) {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Admin or manager only" } },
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
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }

  await connectDb();
  const hotelId = new Types.ObjectId(hotel._id);

  const desired: {
    tableNumber: string;
    restaurantId?: Types.ObjectId;
    section?: string;
    capacity?: number;
    floor?: string;
  }[] = [];

  for (const g of parsed.data.groups) {
    const pad = g.pad ?? 2;
    const start = g.startAt ?? 1;
    const prefix = g.prefix ?? "T-";
    const restaurantId = g.restaurantId ? new Types.ObjectId(g.restaurantId) : undefined;
    for (let i = 0; i < g.count; i++) {
      const seq = String(start + i).padStart(pad, "0");
      desired.push({
        tableNumber: `${prefix}${seq}`,
        restaurantId,
        section: g.section?.toLowerCase(),
        capacity: g.capacity,
        floor: g.floor,
      });
    }
  }

  // Deduplicate inputs
  const byNumber = new Map(desired.map((d) => [d.tableNumber, d]));

  const existing = await Table.find({
    hotelId,
    tableNumber: { $in: Array.from(byNumber.keys()) },
  })
    .select("tableNumber")
    .lean();
  const existingSet = new Set(existing.map((e) => e.tableNumber));

  const toInsert = Array.from(byNumber.values())
    .filter((d) => !existingSet.has(d.tableNumber))
    .map((d) => ({
      hotelId,
      restaurantId: d.restaurantId,
      tableNumber: d.tableNumber,
      floor: d.floor,
      section: d.section ?? "indoor",
      capacity: d.capacity ?? 4,
      status: "available",
      isActive: true,
      metadata: { createdBy: session.sub ? new Types.ObjectId(session.sub) : undefined },
    }));

  const inserted = toInsert.length > 0 ? await Table.insertMany(toInsert, { ordered: false }) : [];

  // Auto-generate a QR code for every newly created table (in-process, no microservice)
  const createdBy = session.sub ? new Types.ObjectId(session.sub) : undefined;
  let qrGenerated = 0;
  for (const table of inserted) {
    try {
      await generateQrInProcess({
        hotelId,
        hotelSubdomain: hotel.subdomain,
        type: "table",
        referenceType: "Table",
        referenceId: String(table._id),
        label: `Table ${table.tableNumber}`,
        createdBy,
      });
      qrGenerated++;
    } catch {
      // Non-fatal — table is created, QR can be generated later
    }
  }

  return NextResponse.json({
    success: true,
    data: {
      requested: desired.length,
      created: inserted.length,
      skipped: existingSet.size,
      skippedNumbers: Array.from(existingSet),
      qrGenerated,
    },
  });
}

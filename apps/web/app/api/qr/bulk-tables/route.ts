import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb, Table } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";
import { generateQrInProcess } from "@/lib/generateQr";

const ROLE_ALLOW = new Set(["admin", "manager"]);

/**
 * POST /api/qr/bulk-tables
 * Generates QR codes for all active tables that don't have one yet.
 * Optionally accepts { tableIds: string[] } to target specific tables.
 */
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

  const body = await req.json().catch(() => ({}));
  const specificIds: string[] | undefined = Array.isArray(body?.tableIds) ? body.tableIds : undefined;

  await connectDb();
  const hotelId = new Types.ObjectId(hotel._id);
  const createdBy = session.sub ? new Types.ObjectId(session.sub) : undefined;

  const tableQuery: Record<string, unknown> = {
    hotelId,
    isActive: true,
    $or: [{ qrCodeId: null }, { qrCodeId: { $exists: false } }],
  };
  if (specificIds?.length) {
    tableQuery._id = { $in: specificIds.map((id) => new Types.ObjectId(id)) };
  }

  const tables = await Table.find(tableQuery)
    .select("_id tableNumber")
    .sort({ section: 1, tableNumber: 1 })
    .lean()
    .exec();

  if (tables.length === 0) {
    return NextResponse.json({
      success: true,
      data: { generated: 0, failed: 0, total: 0, message: "All tables already have QR codes." },
    });
  }

  let generated = 0;
  let failed = 0;

  for (const table of tables) {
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
      generated++;
    } catch {
      failed++;
    }
  }

  return NextResponse.json({
    success: true,
    data: { generated, failed, total: tables.length },
  });
}

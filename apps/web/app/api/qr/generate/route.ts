import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";
import { generateQrInProcess } from "@/lib/generateQr";

const ROLE_ALLOW = new Set(["admin", "manager"]);

const schema = z.object({
  type: z.enum(["table", "room", "menu", "custom"]),
  referenceType: z.enum(["Table", "Room", "Restaurant"]).optional(),
  referenceId: z.string().optional(),
  label: z.string().optional(),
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
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }

  await connectDb();

  const qr = await generateQrInProcess({
    hotelId: new Types.ObjectId(hotel._id),
    hotelSubdomain: hotel.subdomain,
    type: parsed.data.type,
    referenceType: parsed.data.referenceType,
    referenceId: parsed.data.referenceId,
    label: parsed.data.label,
    createdBy: session.sub ? new Types.ObjectId(session.sub) : undefined,
  });

  return NextResponse.json({ success: true, data: qr }, { status: 201 });
}

import { headers } from "next/headers";
import { connectDb, Hotel } from "@atithira/database";
import { getSession } from "./session";

/**
 * Returns the active hotel for the current request.
 *  - If JWT has hotelId (admin/staff), use it (most reliable).
 *  - Else fall back to the slug header set by middleware.
 */
export async function getActiveHotel(): Promise<{
  _id: string;
  name: string;
  slug: string;
  subdomain: string;
} | null> {
  await connectDb();
  const session = await getSession();
  const h = await headers();
  const slug = h.get("x-hotel-slug") ?? "";

  if (session?.hotelId) {
    const hotel = await Hotel.findById(session.hotelId).select("_id name slug subdomain").lean().exec();
    if (hotel) return { _id: String(hotel._id), name: hotel.name, slug: hotel.slug, subdomain: hotel.subdomain };
  }
  if (slug) {
    const hotel = await Hotel.findOne({ $or: [{ slug }, { subdomain: slug }] })
      .select("_id name slug subdomain")
      .lean()
      .exec();
    if (hotel) return { _id: String(hotel._id), name: hotel.name, slug: hotel.slug, subdomain: hotel.subdomain };
  }
  return null;
}

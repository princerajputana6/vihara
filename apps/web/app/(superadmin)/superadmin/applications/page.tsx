import { connectDb, PartnerApplication } from "@atithira/database";
import { ApplicationsClient } from "./ApplicationsClient";

interface PartnerAppRow {
  _id: string;
  businessType: "hotel" | "restaurant" | "both";
  businessName: string;
  proposedSlug: string;
  status: "pending" | "approved" | "rejected" | "info_requested";
  contactPerson: { firstName: string; lastName?: string; email: string; phone: string };
  address: { city: string; state: string };
  createdAt: string;
  rejectionReason?: string;
  hotelDetails?: { totalRooms?: number; starRating?: number };
  restaurantDetails?: { seatingCapacity?: number };
  subscription?: { plan?: string };
  notes?: string;
}

export default async function ApplicationsPage() {
  await connectDb();
  const docs = await PartnerApplication.find().sort({ createdAt: -1 }).limit(200).lean();
  const rows: PartnerAppRow[] = docs.map((d) => {
    const cp = d.contactPerson ?? { firstName: "", lastName: "", email: "", phone: "" };
    const addr = d.address ?? { city: "", state: "" };
    return {
      _id: String(d._id),
      businessType: d.businessType,
      businessName: d.businessName,
      proposedSlug: d.proposedSlug,
      status: d.status,
      contactPerson: {
        firstName: cp.firstName,
        lastName: cp.lastName ?? undefined,
        email: cp.email,
        phone: cp.phone,
      },
      address: { city: addr.city, state: addr.state },
      createdAt: (d as { createdAt?: Date }).createdAt?.toISOString() ?? "",
      rejectionReason: d.rejectionReason ?? undefined,
      hotelDetails: d.hotelDetails
        ? {
            totalRooms: d.hotelDetails.totalRooms ?? undefined,
            starRating: d.hotelDetails.starRating ?? undefined,
          }
        : undefined,
      restaurantDetails: d.restaurantDetails
        ? { seatingCapacity: d.restaurantDetails.seatingCapacity ?? undefined }
        : undefined,
      subscription: d.subscription ? { plan: d.subscription.plan ?? undefined } : undefined,
      notes: d.notes ?? undefined,
    };
  });
  return <ApplicationsClient initial={rows} />;
}

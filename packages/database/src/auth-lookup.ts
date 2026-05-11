import type { Role } from "@atithira/shared-types";
import { SuperAdmin, type SuperAdminDoc } from "./models/SuperAdmin.js";
import { Admin, type AdminDoc } from "./models/Admin.js";
import { Staff, type StaffDoc } from "./models/Staff.js";
import { Hotel } from "./models/Hotel.js";
import type { Types, HydratedDocument } from "mongoose";

export type SuperAdminHydrated = HydratedDocument<SuperAdminDoc>;
export type AdminHydrated = HydratedDocument<AdminDoc>;
export type StaffHydrated = HydratedDocument<StaffDoc>;

export type AuthUser =
  | { kind: "superadmin"; doc: SuperAdminHydrated; role: "superadmin"; hotelId: null }
  | { kind: "admin"; doc: AdminHydrated; role: Role; hotelId: Types.ObjectId | null }
  | { kind: "staff"; doc: StaffHydrated; role: Role; hotelId: Types.ObjectId | null };

/**
 * Locate a user across SuperAdmin, Admin, and Staff collections by email.
 * Returns the first match or null. Includes the password field for comparison.
 *
 * Lookup order — superadmin → admin → staff. SuperAdmins must never collide
 * with hotel-scoped users since their email lives in a separate namespace.
 */
export async function findUserByEmail(email: string): Promise<AuthUser | null> {
  const e = email.trim().toLowerCase();

  const sa = await SuperAdmin.findOne({ email: e }).select("+password").exec();
  if (sa) {
    return { kind: "superadmin", doc: sa, role: "superadmin", hotelId: null };
  }

  const admin = await Admin.findOne({ email: e }).select("+password").exec();
  if (admin) {
    const hotelId = admin.managedHotels?.[0] ?? null;
    return { kind: "admin", doc: admin, role: "admin", hotelId };
  }

  const staff = await Staff.findOne({ "personalInfo.email": e })
    .select("+password")
    .exec();
  if (staff) {
    return {
      kind: "staff",
      doc: staff,
      role: normalizeStaffRole(staff.role),
      hotelId: staff.assignedHotel ?? null,
    };
  }

  return null;
}

/** Normalize legacy staff role values to our public Role enum. */
function normalizeStaffRole(role: string): Role {
  if (role === "hotel_manager") return "manager";
  // Otherwise, assume role already matches our enum
  return role as Role;
}

/** Get the hotel slug for a tenant id (used to embed in JWT). */
export async function getHotelSlug(hotelId: Types.ObjectId | string | null): Promise<string | undefined> {
  if (!hotelId) return undefined;
  const h = await Hotel.findById(hotelId).select("slug subdomain").lean().exec();
  return h?.slug;
}

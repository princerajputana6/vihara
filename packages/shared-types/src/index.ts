// =============================================================================
// Atithira shared types — used across services and Next.js app
// =============================================================================

// ---------- Roles ----------
export type SuperAdminRole = "superadmin";
export type HotelRole =
  | "admin"           // hotel owner/admin
  | "manager"         // operations manager
  | "kitchen_manager" // kitchen lead (KDS)
  | "serviceboy"      // waiter / room service delivery
  | "inventory_staff" // inventory clerk
  | "housekeeping";   // housekeeping staff
export type GuestRole = "customer";
export type Role = SuperAdminRole | HotelRole | GuestRole;

export const ROLE_PORTAL_PATH: Record<Role, string> = {
  superadmin: "/dashboard",
  admin: "/admin",
  manager: "/manager",
  kitchen_manager: "/kitchen",
  serviceboy: "/service",
  inventory_staff: "/inventory",
  housekeeping: "/housekeeping",
  customer: "/",
};

// Mapping of role → which staff/admin Mongoose collection backs it
export const ROLE_COLLECTION: Record<Role, "superadmins" | "admins" | "staffs" | "guests"> = {
  superadmin: "superadmins",
  admin: "admins",
  manager: "staffs",
  kitchen_manager: "staffs",
  serviceboy: "staffs",
  inventory_staff: "staffs",
  housekeeping: "staffs",
  customer: "guests",
};

// ---------- JWT payload ----------
export interface JwtAccessPayload {
  sub: string;            // user id
  role: Role;
  hotelId?: string;       // tenant id (omitted for superadmin)
  hotelSlug?: string;
  email?: string;
  iat?: number;
  exp?: number;
}

export interface JwtRefreshPayload {
  sub: string;
  role: Role;
  hotelId?: string;
  tokenId: string;        // for revocation
  iat?: number;
  exp?: number;
}

// ---------- API envelope ----------
export interface ApiSuccess<T> {
  success: true;
  data: T;
}
export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ---------- Hotel (tenant) ----------
export type HotelType = "hotel" | "restaurant" | "both";
export type HotelStatus = "active" | "suspended" | "trial" | "expired";
export type SubscriptionPlan = "basic" | "pro" | "enterprise";

// ---------- Order ----------
export type OrderType = "room_service" | "dine_in" | "takeaway" | "delivery";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";
export type PaymentStatus = "pending" | "partially_paid" | "paid" | "refunded" | "failed";
export type PaymentMethod = "cash" | "card" | "upi" | "wallet" | "online";

// ---------- Notification ----------
export type NotificationChannel = "in_app" | "push" | "sms" | "email";
export type NotificationType =
  | "new_order"
  | "order_status"
  | "order_ready"
  | "low_stock"
  | "new_request"
  | "system";

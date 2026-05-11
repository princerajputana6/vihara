/**
 * Seed: ensures the platform has working baseline data.
 *  - SuperAdmin (creates or resets credentials)
 *  - Hotel (sample tenant if none exist)
 *  - Restaurant (linked to sample hotel)
 *  - MenuCategory + MenuItem samples
 *  - Tables with QrCodes
 *  - Notifications collection bootstrap
 *
 * Idempotent: re-running will not duplicate data.
 */
import {
  connectDb,
  disconnectDb,
  SuperAdmin,
  Hotel,
  Restaurant,
  MenuCategory,
  MenuItem,
  Table,
  QrCode,
  Notification,
  Admin,
} from "../src/index.js";
import { createLogger, loadEnv, hashPassword, requireEnv, optionalEnv } from "@atithira/shared-utils";
import { randomBytes } from "node:crypto";

loadEnv();
const log = createLogger("seed");

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").substring(0, 40);
}

async function seedSuperAdmin() {
  const email = optionalEnv("SEED_SUPERADMIN_EMAIL", "superadmin@atithira.com").toLowerCase();
  const password = optionalEnv("SEED_SUPERADMIN_PASSWORD", "Atithira@SuperAdmin2026");
  const passwordHash = await hashPassword(password);

  const existing = await SuperAdmin.findOne({ email }).exec();
  if (existing) {
    existing.password = passwordHash;
    existing.isActive = true;
    existing.emailVerified = true;
    await existing.save();
    log.info({ email }, "✓ SuperAdmin password reset (existing)");
  } else {
    const sa = await SuperAdmin.create({
      name: "System Administrator",
      email,
      phone: "9876543210",
      password: passwordHash,
      isActive: true,
      emailVerified: true,
      permissions: [
        "manage_all_hotels",
        "manage_all_restaurants",
        "manage_all_users",
        "view_all_analytics",
        "system_settings",
        "backup_restore",
        "audit_logs",
        "billing_management",
      ],
      systemAccess: {
        canCreateHotels: true,
        canDeleteHotels: true,
        canManageBilling: true,
        canAccessAuditLogs: true,
      },
    });
    log.info({ id: sa._id.toString(), email }, "✓ SuperAdmin created");
  }
  return SuperAdmin.findOne({ email }).exec();
}

async function ensureSampleHotel(superadminId: import("mongoose").Types.ObjectId) {
  let hotel = await Hotel.findOne({ slug: "demo" }).exec();
  if (!hotel) {
    hotel = await Hotel.create({
      name: "Demo Grand Hotel",
      slug: "demo",
      subdomain: "demo",
      type: "both",
      address: {
        street: "1 Demo Street",
        city: "Mumbai",
        state: "Maharashtra",
        country: "India",
        zipCode: "400001",
      },
      contact: { phone: "9000000000", email: "demo@atithira.com" },
      hasRestaurant: true,
      restaurantCapacity: 60,
      totalRooms: 20,
      subscription: { plan: "pro", isActive: true },
      status: "active",
      metadata: { createdBy: superadminId },
    });
    log.info({ id: hotel._id.toString() }, "✓ Demo hotel created");
  } else {
    log.info({ id: hotel._id.toString() }, "• Demo hotel exists");
  }
  return hotel;
}

async function ensureSampleAdmin(
  hotel: { _id: import("mongoose").Types.ObjectId },
  superadminId: import("mongoose").Types.ObjectId,
) {
  const email = "admin@demo.atithira.com";
  let admin = await Admin.findOne({ email }).exec();
  if (!admin) {
    admin = await Admin.create({
      name: "Demo Admin",
      firstName: "Demo",
      lastName: "Admin",
      email,
      phone: "9000000001",
      password: await hashPassword("Demo@Admin2026"),
      role: "admin",
      managedHotels: [hotel._id],
      isActive: true,
      emailVerified: true,
      businessType: "both",
      metadata: { createdBy: superadminId },
    });
    log.info({ email }, "✓ Demo admin created (password: Demo@Admin2026)");
  } else {
    if (!admin.managedHotels?.some((id) => id.equals(hotel._id))) {
      admin.managedHotels = [...(admin.managedHotels ?? []), hotel._id];
      await admin.save();
    }
    log.info({ email }, "• Demo admin exists");
  }
  return admin;
}

async function ensureSampleRestaurant(hotel: { _id: import("mongoose").Types.ObjectId }) {
  let r = await Restaurant.findOne({ hotelId: hotel._id, name: "Demo Dining" }).exec();
  if (!r) {
    r = await Restaurant.create({
      name: "Demo Dining",
      description: "Multi-cuisine restaurant",
      hotelId: hotel._id,
      email: "dining@demo.atithira.com",
      cuisine: ["Indian", "Continental", "Chinese"],
      features: ["dine_in", "takeaway", "delivery", "room_service"],
      isActive: true,
    });
    log.info("✓ Demo restaurant created");
  } else {
    log.info("• Demo restaurant exists");
  }
  return r;
}

async function ensureSampleMenu(
  hotel: { _id: import("mongoose").Types.ObjectId },
  restaurant: { _id: import("mongoose").Types.ObjectId },
) {
  const cats = [
    { name: "Starters", slug: "starters", sortOrder: 1 },
    { name: "Main Course", slug: "main-course", sortOrder: 2 },
    { name: "Breads", slug: "breads", sortOrder: 3 },
    { name: "Desserts", slug: "desserts", sortOrder: 4 },
    { name: "Beverages", slug: "beverages", sortOrder: 5 },
  ];

  const catDocs: Record<string, { _id: import("mongoose").Types.ObjectId }> = {};
  for (const c of cats) {
    let doc = await MenuCategory.findOne({ hotelId: hotel._id, slug: c.slug }).exec();
    if (!doc) {
      doc = await MenuCategory.create({ ...c, hotelId: hotel._id, restaurantId: restaurant._id });
      log.info({ name: c.name }, "  ✓ category created");
    }
    catDocs[c.slug] = doc;
  }

  const items = [
    { slug: "paneer-tikka", name: "Paneer Tikka", price: 280, cat: "starters", isVegetarian: true, tags: ["bestseller"] },
    { slug: "chicken-65", name: "Chicken 65", price: 320, cat: "starters", spiceLevel: 4 },
    { slug: "butter-chicken", name: "Butter Chicken", price: 380, cat: "main-course", tags: ["bestseller"] },
    { slug: "paneer-butter-masala", name: "Paneer Butter Masala", price: 340, cat: "main-course", isVegetarian: true },
    { slug: "dal-makhani", name: "Dal Makhani", price: 260, cat: "main-course", isVegetarian: true },
    { slug: "garlic-naan", name: "Garlic Naan", price: 80, cat: "breads", isVegetarian: true },
    { slug: "tandoori-roti", name: "Tandoori Roti", price: 40, cat: "breads", isVegetarian: true },
    { slug: "gulab-jamun", name: "Gulab Jamun (2pc)", price: 120, cat: "desserts", isVegetarian: true },
    { slug: "fresh-lime-soda", name: "Fresh Lime Soda", price: 90, cat: "beverages", isVegetarian: true },
    { slug: "masala-chai", name: "Masala Chai", price: 60, cat: "beverages", isVegetarian: true },
  ];

  for (const it of items) {
    const exists = await MenuItem.findOne({ hotelId: hotel._id, slug: it.slug }).exec();
    if (exists) continue;
    await MenuItem.create({
      hotelId: hotel._id,
      restaurantId: restaurant._id,
      category: catDocs[it.cat]!._id,
      name: it.name,
      slug: it.slug,
      price: it.price,
      isVegetarian: it.isVegetarian ?? false,
      spiceLevel: it.spiceLevel ?? 1,
      tags: it.tags ?? [],
      isAvailable: true,
      preparationTime: 15,
    });
  }
  log.info("✓ Menu items seeded");
}

async function ensureSampleTablesAndQR(
  hotel: { _id: import("mongoose").Types.ObjectId; subdomain: string },
  restaurant: { _id: import("mongoose").Types.ObjectId },
  rootDomain: string,
) {
  const protocol = "http://"; // dev default
  const host = `${hotel.subdomain}.${rootDomain}`;

  for (let i = 1; i <= 6; i++) {
    const tableNumber = `T-${String(i).padStart(2, "0")}`;
    let table = await Table.findOne({ hotelId: hotel._id, tableNumber }).exec();
    if (!table) {
      table = await Table.create({
        hotelId: hotel._id,
        restaurantId: restaurant._id,
        tableNumber,
        section: i <= 4 ? "indoor" : "outdoor",
        capacity: 4,
        status: "available",
      });
    }
    let qr = await QrCode.findOne({ referenceId: table._id, type: "table" }).exec();
    if (!qr) {
      const code = randomBytes(4).toString("hex");
      qr = await QrCode.create({
        hotelId: hotel._id,
        type: "table",
        referenceType: "Table",
        referenceId: table._id,
        code,
        url: `${protocol}${host}:3000/?qr=${code}`,
        label: tableNumber,
        isActive: true,
      });
      table.qrCodeId = qr._id;
      await table.save();
    }
  }
  log.info("✓ Tables & QR codes seeded (6 tables)");
}

(async () => {
  try {
    await connectDb();
    const sa = await seedSuperAdmin();
    const hotel = await ensureSampleHotel(sa!._id);
    await ensureSampleAdmin(hotel, sa!._id);
    const restaurant = await ensureSampleRestaurant(hotel);
    await ensureSampleMenu(hotel, restaurant);
    const rootDomain = optionalEnv("ROOT_DOMAIN", "atithira.local");
    await ensureSampleTablesAndQR(
      { _id: hotel._id, subdomain: hotel.subdomain },
      restaurant,
      rootDomain,
    );

    // Touch notifications collection so it exists
    await Notification.createIndexes();

    log.info("");
    log.info("════════════════════════════════════════════════════════");
    log.info("  ✅ SEED COMPLETE");
    log.info("════════════════════════════════════════════════════════");
    log.info(`  SuperAdmin: ${optionalEnv("SEED_SUPERADMIN_EMAIL", "superadmin@atithira.com")}`);
    log.info(`  Password:   ${optionalEnv("SEED_SUPERADMIN_PASSWORD", "Atithira@SuperAdmin2026")}`);
    log.info(`  Demo Admin: admin@demo.atithira.com / Demo@Admin2026`);
    log.info(`  Demo URL:   http://demo.${optionalEnv("ROOT_DOMAIN", "atithira.local")}:3000`);
    log.info("════════════════════════════════════════════════════════");
  } catch (e) {
    log.error({ err: e }, "Seed failed");
    process.exitCode = 1;
  } finally {
    await disconnectDb();
  }
})();

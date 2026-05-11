/**
 * Migration: backfill new fields on existing collections, sync indexes.
 * Idempotent — safe to run repeatedly.
 */
import mongoose from "mongoose";
import { connectDb, disconnectDb, Hotel } from "../src/index.js";
import { createLogger, loadEnv } from "@atithira/shared-utils";

loadEnv();
const log = createLogger("migrate");

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 40);
}

async function cleanupHotelGeo() {
  // Existing docs may have `address.coordinates: { type: "Point" }` with no
  // coordinates array. The pre-existing non-sparse 2dsphere index rejects
  // these. Strip the malformed sub-object before we touch indexes.
  const res = await Hotel.collection.updateMany(
    { "address.coordinates.coordinates": { $exists: false } },
    { $unset: { "address.coordinates": "" } },
  );
  if (res.modifiedCount) {
    log.info({ modified: res.modifiedCount }, "Cleaned malformed hotel.address.coordinates");
  }
}

async function dropStaleIndex(collectionName: string, indexName: string) {
  try {
    const coll = mongoose.connection.db?.collection(collectionName);
    if (!coll) return;
    const indexes = await coll.indexes();
    if (indexes.some((i) => i.name === indexName)) {
      await coll.dropIndex(indexName);
      log.info({ collection: collectionName, index: indexName }, "Dropped stale index");
    }
  } catch (e) {
    log.warn({ err: e, collection: collectionName, index: indexName }, "Could not drop index");
  }
}

async function backfillHotelSlugs() {
  const hotels = await Hotel.find({
    $or: [{ slug: { $exists: false } }, { subdomain: { $exists: false } }, { slug: null }, { subdomain: null }],
  }).exec();
  if (hotels.length === 0) {
    log.info("No hotels need slug/subdomain backfill");
    return;
  }
  log.info({ count: hotels.length }, "Backfilling hotel slug + subdomain");

  const used = new Set<string>(
    (await Hotel.find({}, { slug: 1, subdomain: 1 }).lean().exec()).flatMap((h) =>
      [h.slug, h.subdomain].filter((v): v is string => Boolean(v)),
    ),
  );

  for (const h of hotels) {
    let base = slugify(h.name) || `hotel-${h._id.toString().slice(-6)}`;
    let slug = base;
    let i = 1;
    while (used.has(slug)) {
      slug = `${base}-${i++}`;
    }
    used.add(slug);
    h.slug = slug;
    h.subdomain = slug;
    await h.save();
    log.info({ id: h._id.toString(), name: h.name, slug }, "  Updated hotel");
  }
}

async function syncIndexes() {
  log.info("Syncing indexes for all registered models...");
  const names = mongoose.modelNames();
  for (const name of names) {
    const M = mongoose.model(name);
    try {
      await M.syncIndexes();
      log.info(`  ✓ ${name}`);
    } catch (e) {
      log.error({ err: e, model: name }, `  ✗ ${name} index sync failed`);
    }
  }
}

(async () => {
  try {
    await connectDb();
    await cleanupHotelGeo();
    // Drop the legacy non-sparse 2dsphere index — syncIndexes() recreates it as sparse
    await dropStaleIndex("hotels", "address.coordinates_2dsphere");
    await backfillHotelSlugs();
    await syncIndexes();
    log.info("Migration complete");
  } catch (e) {
    log.error({ err: e }, "Migration failed");
    process.exitCode = 1;
  } finally {
    await disconnectDb();
  }
})();

import { Router } from "express";
import {
  startService,
  asyncHandler,
  ok,
  NotFound,
  envInt,
  requireAuth,
} from "@atithira/shared-utils";
import { connectDb, Notification } from "@atithira/database";
import { Types } from "mongoose";

const router = Router();

router.get(
  "/api/notifications",
  requireAuth(),
  asyncHandler(async (req, res) => {
    const me = new Types.ObjectId(req.user!.sub);
    const onlyUnread = req.query.unread === "true";
    const role = req.user!.role;
    const hotelId = req.user!.hotelId ? new Types.ObjectId(req.user!.hotelId) : null;

    const q: Record<string, unknown> = {
      $or: [{ recipientId: me }, ...(hotelId ? [{ hotelId, recipientRole: role }] : [])],
    };
    if (onlyUnread) q.isRead = false;
    const list = await Notification.find(q).sort({ createdAt: -1 }).limit(100).lean().exec();
    return ok(res, list);
  }),
);

router.get(
  "/api/notifications/unread-count",
  requireAuth(),
  asyncHandler(async (req, res) => {
    const me = new Types.ObjectId(req.user!.sub);
    const hotelId = req.user!.hotelId ? new Types.ObjectId(req.user!.hotelId) : null;
    const role = req.user!.role;
    const count = await Notification.countDocuments({
      isRead: false,
      $or: [{ recipientId: me }, ...(hotelId ? [{ hotelId, recipientRole: role }] : [])],
    });
    return ok(res, { count });
  }),
);

router.patch(
  "/api/notifications/:id/read",
  requireAuth(),
  asyncHandler(async (req, res) => {
    const updated = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true, readAt: new Date() },
      { new: true },
    ).exec();
    if (!updated) throw NotFound("Notification not found");
    return ok(res, updated);
  }),
);

router.post(
  "/api/notifications/read-all",
  requireAuth(),
  asyncHandler(async (req, res) => {
    const me = new Types.ObjectId(req.user!.sub);
    const hotelId = req.user!.hotelId ? new Types.ObjectId(req.user!.hotelId) : null;
    const role = req.user!.role;
    await Notification.updateMany(
      {
        isRead: false,
        $or: [{ recipientId: me }, ...(hotelId ? [{ hotelId, recipientRole: role }] : [])],
      },
      { isRead: true, readAt: new Date() },
    );
    return ok(res, { readAll: true });
  }),
);

await startService({
  name: "notification-service",
  port: envInt("NOTIFICATION_SERVICE_PORT", 4005),
  connectDb,
  routes: (app) => app.use(router),
});

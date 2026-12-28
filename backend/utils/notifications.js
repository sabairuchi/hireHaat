import mongoose from "mongoose";
import Notification from "../models/notification.js";
import User from "../models/user.js";

/**
 * Best-effort notification creation with optional deduplication key.
 * Never throws so notification errors cannot break core booking/payment workflows.
 */
export async function createNotification({
  recipient,
  role,
  title,
  message,
  type,
  relatedBooking = null,
  relatedPayment = null,
  relatedEntityId = "",
  link = "",
  dedupeKey,
}) {
  if (!recipient || !role || !title || !message || !type) return null;
  try {
    const doc = await Notification.create({
      recipient,
      role,
      title: String(title).trim().slice(0, 140),
      message: String(message).trim().slice(0, 500),
      type,
      relatedBooking,
      relatedPayment,
      relatedEntityId: String(relatedEntityId || "").trim(),
      link: String(link || "").trim(),
      ...(dedupeKey ? { dedupeKey: String(dedupeKey).trim() } : {}),
    });
    return doc;
  } catch (error) {
    // Ignore duplicate key error when webhook or repeated request retries
    if (error?.code === 11000) return null;
    console.error("[Notification] Failed to create notification:", error?.message || error);
    return null;
  }
}

export async function notifyAdmins({
  title,
  message,
  type,
  relatedBooking = null,
  relatedPayment = null,
  relatedEntityId = "",
  link = "/admin/dashboard",
  dedupeKeyPrefix = "",
}) {
  if (mongoose.connection.readyState !== 1) return [];
  try {
    const admins = await User.find({ role: "admin", accountStatus: "active" })
      .select("_id")
      .lean();

    if (!admins.length) return [];

    const results = await Promise.all(
      admins.map((admin) =>
        createNotification({
          recipient: admin._id,
          role: "admin",
          title,
          message,
          type,
          relatedBooking,
          relatedPayment,
          relatedEntityId,
          link,
          dedupeKey: dedupeKeyPrefix ? `${dedupeKeyPrefix}:${admin._id}` : undefined,
        })
      )
    );
    return results.filter(Boolean);
  } catch (error) {
    console.error("[Notification] Failed to notify admins:", error?.message || error);
    return [];
  }
}

import mongoose from "mongoose";
import Notification from "../models/notification.js";

// GET /api/notifications (Authenticated - scoped to req.user._id)
export const listMyNotifications = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const unreadOnly = String(req.query.unreadOnly || "") === "true";

    const filter = { recipient: req.user._id };
    if (unreadOnly) {
      filter.isRead = false;
    }

    const [items, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    return res.status(200).json({
      success: true,
      data: items,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load notifications.",
    });
  }
};

// GET /api/notifications/unread-count (Authenticated)
export const getUnreadNotificationCount = async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });
    return res.status(200).json({
      success: true,
      data: { unreadCount },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch unread notification count.",
    });
  }
};

// PATCH /api/notifications/:id/read (Authenticated, owner-scoped)
export const markNotificationAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Valid notification ID is required.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user._id },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    ).lean();

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: notification,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to update notification.",
    });
  }
};

// PATCH /api/notifications/read-all (Authenticated, owner-scoped)
export const markAllNotificationsAsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      data: { modifiedCount: result.modifiedCount || 0 },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to mark notifications as read.",
    });
  }
};

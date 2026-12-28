import test from "node:test";
import assert from "node:assert/strict";
import Notification from "../models/notification.js";
import { createNotification } from "../utils/notifications.js";
import {
  getUnreadNotificationCount,
  listMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../controllers/notificationController.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("createNotification returns null on missing required fields", async () => {
  const result = await createNotification({ recipient: "65f000000000000000000001" });
  assert.equal(result, null);
});

test("createNotification swallows duplicate key errors (code 11000) for webhook idempotency", async () => {
  const origCreate = Notification.create;
  Notification.create = async () => {
    const err = new Error("E11000 duplicate key");
    err.code = 11000;
    throw err;
  };
  try {
    const result = await createNotification({
      recipient: "65f000000000000000000001",
      role: "customer",
      title: "Payment Successful",
      message: "Payment captured",
      type: "payment_success",
      dedupeKey: "payment_success:customer:123",
    });
    assert.equal(result, null);
  } finally {
    Notification.create = origCreate;
  }
});

test("markNotificationAsRead rejects invalid notification ObjectId", async () => {
  const res = createMockRes();
  await markNotificationAsRead(
    { params: { id: "bad-id" }, user: { _id: "65f000000000000000000001" } },
    res
  );
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test("markNotificationAsRead scopes updates strictly to req.user._id (ownership enforcement)", async () => {
  const origFindOneAndUpdate = Notification.findOneAndUpdate;
  let capturedFilter = null;
  Notification.findOneAndUpdate = (filter) => {
    capturedFilter = filter;
    return { lean: async () => null };
  };
  try {
    const res = createMockRes();
    await markNotificationAsRead(
      {
        params: { id: "65f000000000000000000099" },
        user: { _id: "65f000000000000000000001" },
      },
      res
    );
    assert.equal(capturedFilter._id, "65f000000000000000000099");
    assert.equal(capturedFilter.recipient, "65f000000000000000000001");
    assert.equal(res.statusCode, 404);
  } finally {
    Notification.findOneAndUpdate = origFindOneAndUpdate;
  }
});

test("listMyNotifications paginates and scopes to recipient", async () => {
  const origFind = Notification.find;
  const origCount = Notification.countDocuments;
  let seenFilter = null;
  let seenSkip = null;
  let seenLimit = null;

  Notification.find = (filter) => {
    seenFilter = filter;
    return {
      sort: () => ({
        skip: (s) => {
          seenSkip = s;
          return {
            limit: (l) => {
              seenLimit = l;
              return { lean: async () => [{ _id: "n1", title: "Hello", isRead: false }] };
            },
          };
        },
      }),
    };
  };
  Notification.countDocuments = async () => 25;

  try {
    const res = createMockRes();
    await listMyNotifications(
      { query: { page: "2", limit: "10", unreadOnly: "true" }, user: { _id: "u1" } },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(seenFilter.recipient, "u1");
    assert.equal(seenFilter.isRead, false);
    assert.equal(seenSkip, 10);
    assert.equal(seenLimit, 10);
    assert.equal(res.body.pagination.totalPages, 3);
    assert.equal(res.body.unreadCount, 25);
  } finally {
    Notification.find = origFind;
    Notification.countDocuments = origCount;
  }
});

test("getUnreadNotificationCount and markAllNotificationsAsRead are scoped to req.user._id", async () => {
  const origCount = Notification.countDocuments;
  const origUpdateMany = Notification.updateMany;
  let countFilter = null;
  let updateFilter = null;

  Notification.countDocuments = async (f) => {
    countFilter = f;
    return 4;
  };
  Notification.updateMany = async (f) => {
    updateFilter = f;
    return { modifiedCount: 4 };
  };

  try {
    const res1 = createMockRes();
    await getUnreadNotificationCount({ user: { _id: "u42" } }, res1);
    assert.equal(countFilter.recipient, "u42");
    assert.equal(countFilter.isRead, false);
    assert.equal(res1.body.data.unreadCount, 4);

    const res2 = createMockRes();
    await markAllNotificationsAsRead({ user: { _id: "u42" } }, res2);
    assert.equal(updateFilter.recipient, "u42");
    assert.equal(updateFilter.isRead, false);
    assert.equal(res2.body.data.modifiedCount, 4);
  } finally {
    Notification.countDocuments = origCount;
    Notification.updateMany = origUpdateMany;
  }
});

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../services/notificationService";
import "./NotificationBell.css";

function formatRelativeTime(dateInput) {
  if (!dateInput) return "";
  const diffSec = Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(dateInput).toLocaleDateString("en-IN");
}

export default function NotificationBell({ variant = "light" }) {
  const navigate = useNavigate();
  const wrapRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyAll, setBusyAll] = useState(false);

  const loadList = useCallback(async (targetPage = 1) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchNotifications({ page: targetPage, limit: 10 });
      setItems(res.items);
      setUnreadCount(res.unreadCount);
      setPage(res.pagination.page);
      setTotalPages(res.pagination.totalPages);
    } catch {
      setError("Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const poll = () => {
      fetchUnreadNotificationCount()
        .then((count) => {
          if (active) setUnreadCount(count);
        })
        .catch(() => {});
    };
    poll();
    const timer = setInterval(poll, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) loadList(1);
  };

  const handleItemClick = async (item) => {
    if (!item.isRead) {
      try {
        await markNotificationRead(item._id);
        setItems((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Keep panel usable
      }
    }
    if (item.link) {
      setOpen(false);
      navigate(item.link);
    }
  };

  const handleMarkAll = async () => {
    if (busyAll || unreadCount === 0) return;
    setBusyAll(true);
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } finally {
      setBusyAll(false);
    }
  };

  return (
    <div className="hh-notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`hh-notif-btn ${variant === "dark" ? "dark" : ""}`}
        onClick={handleToggle}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="hh-notif-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="hh-notif-panel" role="dialog" aria-label="Notifications">
          <div className="hh-notif-head">
            <strong>Notifications</strong>
            <button
              type="button"
              className="hh-notif-mark-all"
              onClick={handleMarkAll}
              disabled={busyAll || unreadCount === 0}
            >
              <CheckCheck size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
              Mark all read
            </button>
          </div>

          <div className="hh-notif-list">
            {loading ? (
              <div className="hh-notif-empty">Loading notifications...</div>
            ) : error ? (
              <div className="hh-notif-empty">
                <div>{error}</div>
                <button
                  type="button"
                  className="hh-notif-page-btn"
                  style={{ marginTop: 8 }}
                  onClick={() => loadList(page)}
                >
                  Retry
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="hh-notif-empty">You&apos;re all caught up!</div>
            ) : (
              items.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  className={`hh-notif-item ${n.isRead ? "" : "unread"}`}
                  onClick={() => handleItemClick(n)}
                >
                  <span className={`hh-notif-dot ${n.isRead ? "read" : ""}`} aria-hidden="true" />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="hh-notif-title">{n.title}</div>
                    <div className="hh-notif-msg">{n.message}</div>
                    <div className="hh-notif-time">{formatRelativeTime(n.createdAt)}</div>
                  </div>
                </button>
              ))
            )}
          </div>

          {totalPages > 1 && (
            <div className="hh-notif-foot">
              <button
                type="button"
                className="hh-notif-page-btn"
                disabled={page <= 1 || loading}
                onClick={() => loadList(page - 1)}
              >
                Prev
              </button>
              <span>
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                className="hh-notif-page-btn"
                disabled={page >= totalPages || loading}
                onClick={() => loadList(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

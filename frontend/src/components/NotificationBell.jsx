
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Bell,
  CheckCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Info,
  Clock,
} from "lucide-react";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../api/notificationService";

// Format notification time
function formatNotificationTime(value) {
  if (!value) return "Recently";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Recently";
  }

  return date.toLocaleString();
}

// Get notification icon
function getNotificationIcon(type) {
  if (type === "INCIDENT_OPENED") {
    return <AlertTriangle size={19} />;
  }

  if (type === "INCIDENT_RESOLVED") {
    return <CheckCircle2 size={19} />;
  }

  return <Info size={19} />;
}

// Get notification icon styling
function getNotificationStyle(type) {
  if (type === "INCIDENT_OPENED") {
    return "bg-red-50 text-red-600";
  }

  if (type === "INCIDENT_RESOLVED") {
    return "bg-emerald-50 text-emerald-600";
  }

  if (type === "AI_ANALYSIS_READY") {
    return "bg-blue-50 text-blue-600";
  }

  return "bg-slate-100 text-slate-600";
}

function NotificationBell() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  // Load notifications when component mounts

useEffect(() => {
  let ignore = false;

  // Fetch the latest notifications
  const loadNotifications = async () => {
    try {
      const response = await getNotifications({
        limit: 10,
      });

      if (!ignore) {
        setNotifications(response.notifications || []);
        setUnreadCount(response.unreadCount || 0);
        setError("");
      }
    } catch (err) {
      if (!ignore) {
        setError(
          err.response?.data?.message ||
            "Unable to load notifications."
        );
      }
    } finally {
      if (!ignore) {
        setLoading(false);
      }
    }
  };

  // Initial notification loading
  loadNotifications();

  // Automatically refresh every 15 seconds
  const intervalId = window.setInterval(
    loadNotifications,
    15000
  );

  // Clean up when component unmounts
  return () => {
    ignore = true;
    window.clearInterval(intervalId);
  };
}, []);


  // Refresh notifications
  const refreshNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getNotifications({ limit: 10 });

      setNotifications(response.notifications || []);
      setUnreadCount(response.unreadCount || 0);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to refresh notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  // Open notification panel
  const handleToggle = () => {
    const nextOpen = !open;

    setOpen(nextOpen);

    if (nextOpen) {
      refreshNotifications();
    }
  };

  // Mark one notification as read
  const handleMarkRead = async (notification) => {
    if (notification.is_read) return;

    try {
      setActionLoading(true);
      setError("");

      await markNotificationRead(notification.id);

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id
            ? { ...item, is_read: 1 }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));

    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to mark notification as read."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Mark every notification as read
  const handleMarkAllRead = async () => {
    try {
      setActionLoading(true);
      setError("");

      await markAllNotificationsRead();

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: 1,
        }))
      );

      setUnreadCount(0);

    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to mark all notifications as read."
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Open incident management from notification
  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await handleMarkRead(notification);
    }

    setOpen(false);
    navigate("/incidents");
  };

  return (
    <div className="relative">

      {/* Notification Bell */}
      <button
        onClick={handleToggle}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={open}
        title="Notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/40 cursor-pointer"
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#0F766E] bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown */}
      {open && (
        <div className="absolute right-0 top-full z-50 mt-3 w-[calc(100vw-2rem)] max-w-96 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl shadow-slate-900/15">

          {/* Dropdown Header */}
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">

            <div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Notifications
              </h3>

              <p className="mt-1 text-xs text-[#64748B]">
                {unreadCount} unread notifications
              </p>
            </div>

            <div className="flex items-center gap-2">

              <button
                onClick={refreshNotifications}
                disabled={loading || actionLoading}
                title="Refresh notifications"
                className="rounded-lg p-2 text-[#64748B] transition hover:bg-slate-100 hover:text-[#0F766E] disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
              </button>

              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  disabled={actionLoading}
                  title="Mark all as read"
                  className="rounded-lg p-2 text-[#0F766E] transition hover:bg-teal-50 disabled:opacity-50"
                >
                  <CheckCheck size={18} />
                </button>
              )}

            </div>
          </div>

          {/* Notification Content */}
          <div className="max-h-96 overflow-y-auto">

            {error && (
              <div className="m-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            {loading ? (

              <div className="p-10 text-center">
                <RefreshCw
                  size={25}
                  className="mx-auto animate-spin text-[#0F766E]"
                />

                <p className="mt-3 text-sm text-[#64748B]">
                  Loading notifications...
                </p>
              </div>

            ) : notifications.length === 0 ? (

              <div className="p-10 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-[#0F766E]">
                  <Bell size={26} />
                </div>

                <h4 className="mt-4 font-semibold text-[#0F172A]">
                  All caught up!
                </h4>

                <p className="mt-2 text-xs text-[#64748B]">
                  You don't have any notifications yet.
                </p>
              </div>

            ) : (

              <div className="divide-y divide-[#F1F5F9]">

                {notifications.map((notification) => (
                  <button
                    key={notification.id}
                    onClick={() =>
                      handleNotificationClick(notification)
                    }
                    disabled={actionLoading}
                    className={`flex w-full gap-3 px-5 py-4 text-left transition hover:bg-[#F8FAFC] disabled:opacity-60 ${
                      !notification.is_read
                        ? "bg-teal-50/40"
                        : "bg-white"
                    }`}
                  >

                    {/* Type Icon */}
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${getNotificationStyle(notification.notification_type)}`}
                    >
                      {getNotificationIcon(notification.notification_type)}
                    </div>

                    {/* Notification Details */}
                    <div className="min-w-0 flex-1">

                      <div className="flex items-start justify-between gap-2">

                        <p className="text-sm font-semibold text-[#0F172A]">
                          {notification.title}
                        </p>

                        {!notification.is_read && (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0F766E]" />
                        )}

                      </div>

                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#64748B]">
                        {notification.message}
                      </p>

                      <p className="mt-2 flex items-center gap-1 text-[11px] text-[#94A3B8]">
                        <Clock size={11} />
                        {formatNotificationTime(notification.created_at)}
                      </p>

                    </div>

                  </button>
                ))}

              </div>

            )}

          </div>

          {/* Dropdown Footer */}
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3">

            <button
              onClick={() => {
                setOpen(false);
                navigate("/incidents");
              }}
              className="w-full rounded-lg py-2.5 text-center text-sm font-semibold text-[#0F766E] transition hover:bg-teal-50"
            >
              View Incident Management
            </button>

          </div>

        </div>
      )}

    </div>
  );
}

export default NotificationBell;

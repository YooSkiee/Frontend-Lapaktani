import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

// Shared state & deduplikasi request antar instance NotificationBell & MobileBottomNav
let sharedNotifCache = {
  notifications: [],
  unreadCount: 0,
  lastFetchedAt: 0,
  inFlightPromise: null,
};
const notifSubscribers = new Set();

const broadcastNotifUpdate = () => {
  notifSubscribers.forEach((fn) => fn({ ...sharedNotifCache }));
};

export function subscribeNotifCache(callback) {
  notifSubscribers.add(callback);
  callback({ ...sharedNotifCache });
  return () => notifSubscribers.delete(callback);
}

export async function loadSharedNotifications(token, force = false) {
  if (!token) return;
  const now = Date.now();

  if (!force && now - sharedNotifCache.lastFetchedAt < 8000) {
    broadcastNotifUpdate();
    return;
  }

  if (sharedNotifCache.inFlightPromise) {
    return sharedNotifCache.inFlightPromise;
  }

  sharedNotifCache.inFlightPromise = (async () => {
    try {
      const res = await fetch(
        "https://lapaktani-backend.wasmer.app/api/notifications",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      const result = await res.json();
      if (res.ok && result.success) {
        sharedNotifCache.notifications = result.data || [];
        sharedNotifCache.unreadCount = result.unread_count || 0;
        sharedNotifCache.lastFetchedAt = Date.now();
        broadcastNotifUpdate();
      }
    } catch (err) {
      // Abaikan error jaringan sementara saat polling
    } finally {
      sharedNotifCache.inFlightPromise = null;
    }
  })();

  return sharedNotifCache.inFlightPromise;
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState(
    sharedNotifCache.notifications
  );
  const [unreadCount, setUnreadCount] = useState(sharedNotifCache.unreadCount);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) return;

    const unsubscribe = subscribeNotifCache((cache) => {
      setNotifications(cache.notifications);
      setUnreadCount(cache.unreadCount);
    });

    const initialTimer = setTimeout(() => {
      loadSharedNotifications(token);
    }, 600);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadSharedNotifications(token);
      }
    }, 30000);

    return () => {
      unsubscribe();
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [token]);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      try {
        await fetch(
          `https://lapaktani-backend.wasmer.app/api/notifications/${notif.id}/read`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        );
        sharedNotifCache.notifications = sharedNotifCache.notifications.map(
          (n) => (n.id === notif.id ? { ...n, is_read: true } : n)
        );
        sharedNotifCache.unreadCount = Math.max(
          0,
          sharedNotifCache.unreadCount - 1
        );
        broadcastNotifUpdate();
      } catch (err) {}
    }

    setIsOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch(
        "https://lapaktani-backend.wasmer.app/api/notifications/read-all",
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      sharedNotifCache.notifications = sharedNotifCache.notifications.map(
        (n) => ({
          ...n,
          is_read: true,
        })
      );
      sharedNotifCache.unreadCount = 0;
      broadcastNotifUpdate();
    } catch (err) {}
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "order":
        return "📦";
      case "chat":
        return "💬";
      case "review":
        return "⭐";
      default:
        return "🔔";
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) loadSharedNotifications(token, true);
        }}
        className="relative p-1.5 md:p-0 flex items-center gap-1 hover:text-yellow-200 font-semibold transition-colors focus:outline-none"
        title="Notifikasi"
      >
        <span className="text-lg md:text-xs leading-none">
          🔔 <span className="hidden md:inline">Notifikasi</span>
        </span>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 md:static bg-red-500 text-white text-[9px] md:text-[10px] font-black px-1 md:px-1.5 py-0.2 rounded-full leading-tight shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed md:absolute top-14 md:top-auto left-2 right-2 md:left-auto md:right-0 md:mt-2.5 md:w-96 bg-white text-slate-800 rounded-sm shadow-2xl border border-slate-200 z-50 overflow-hidden">
          <div className="px-4 py-2.5 bg-[#FAFAFA] border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Notifikasi Baru ({unreadCount})
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-bold text-emerald-600 hover:underline"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1.5">
                <div className="text-3xl">🔔</div>
                <div className="text-xs font-bold text-slate-600">
                  Belum ada notifikasi
                </div>
                <div className="text-[11px] text-slate-400">
                  Info pesanan, chat, dan ulasan akan muncul di sini.
                </div>
              </div>
            ) : (
              notifications.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => handleNotificationClick(notif)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                    notif.is_read
                      ? "bg-white hover:bg-slate-50"
                      : "bg-emerald-50/70 hover:bg-emerald-50"
                  }`}
                >
                  <span className="text-lg shrink-0 mt-0.5">
                    {getTypeIcon(notif.type)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {notif.title}
                      </span>
                      {!notif.is_read && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0"></span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug mt-0.5 line-clamp-2">
                      {notif.message}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {notif.created_at
                        ? new Date(notif.created_at).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
